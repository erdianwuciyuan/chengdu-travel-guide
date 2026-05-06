const express = require('express');
const path = require('path');
const axios = require('axios');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const dbStatus = db.checkDatabase();
if (!dbStatus.ok) {
    console.warn('=================================================================');
    console.warn('  数据库未初始化！');
    console.warn('  ' + dbStatus.message);
    console.warn('  请运行: npm run init');
    console.warn('=================================================================');
} else {
    console.log('  数据库就绪，数据已加载');
}

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/api/attractions', (req, res) => {
    if (!db.tableExists()) {
        return res.status(503).json({ error: '数据库未初始化，请运行 npm run init' });
    }
    const { category } = req.query;
    try {
        const attractions = db.getAllAttractions(category);
        res.json(attractions);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/attractions/:id', (req, res) => {
    if (!db.tableExists()) {
        return res.status(503).json({ error: '数据库未初始化，请运行 npm run init' });
    }
    try {
        const attraction = db.getAttractionById(parseInt(req.params.id));
        if (!attraction) {
            return res.status(404).json({ error: '未找到该记录' });
        }
        res.json(attraction);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/attractions', (req, res) => {
    if (!db.tableExists()) {
        return res.status(503).json({ error: '数据库未初始化，请运行 npm run init' });
    }
    try {
        const { name, description, image_url, category, rating, location } = req.body;
        if (!name || !category) {
            return res.status(400).json({ error: '名称和类别为必填项' });
        }
        const result = db.createAttraction({ name, description, image_url, category, rating, location });
        res.status(201).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/attractions/:id', (req, res) => {
    if (!db.tableExists()) {
        return res.status(503).json({ error: '数据库未初始化，请运行 npm run init' });
    }
    try {
        const { name, description, image_url, category, rating, location } = req.body;
        if (!name || !category) {
            return res.status(400).json({ error: '名称和类别为必填项' });
        }
        const success = db.updateAttraction(parseInt(req.params.id), { name, description, image_url, category, rating, location });
        if (!success) {
            return res.status(404).json({ error: '未找到该记录' });
        }
        res.json({ id: req.params.id, ...req.body });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/attractions/:id', (req, res) => {
    if (!db.tableExists()) {
        return res.status(503).json({ error: '数据库未初始化，请运行 npm run init' });
    }
    try {
        const success = db.deleteAttraction(parseInt(req.params.id));
        if (!success) {
            return res.status(404).json({ error: '未找到该记录' });
        }
        res.json({ message: '删除成功' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ========== 联网搜索 API ==========
const SEARCH_CONFIG = {
    bing: {
        name: 'Bing 搜索',
        url: (q, cat) => `https://www.bing.com/search?q=${encodeURIComponent(q + ' 成都')}`,
        extract: (html, query) => {
            const results = [];
            const titleRegex = /<h2[^>]*>\s*<a[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/gi;
            const descRegex = /<p[^>]*class="[^"]*b_paractraph[^"]*"[^>]*>([^<]*)</gi;
            let match;
            let count = 0;
            while ((match = titleRegex.exec(html)) !== null && count < 5) {
                const url = match[1];
                const title = match[2].replace(/<[^>]*>/g, '').trim();
                results.push({ title, url, snippet: '', source: 'Bing' });
                count++;
            }
            const descMatches = [...html.matchAll(/<p[^>]*class="[^"]*b_paractraph[^"]*"[^>]*>([^<]*)</gi)].map(m => m[1].trim()).filter(t => t.length > 20);
            results.forEach((r, i) => {
                if (descMatches[i]) r.snippet = descMatches[i].substring(0, 120) + '...';
            });
            return results;
        }
    },
    qunar: {
        name: '去哪儿旅行',
        url: (q, cat) => `https://www.qunar.com/search.html?q=${encodeURIComponent(q + ' 成都')}&from=searchRecommend`,
        extract: (html, query) => {
            const results = [];
            const regex = /<a[^>]*href="(https?:\/\/hotel\.qunar\.com[^"]*|https?:\/\/flight\.qunar\.com[^"]*)"[^>]*>\s*([^<]*)<\/a>/gi;
            const descRegex = /<p[^>]*>([^<]{30,150})/gi;
            let match;
            let count = 0;
            const seen = new Set();
            while ((match = regex.exec(html)) !== null && count < 5) {
                const url = match[1];
                const title = match[2].replace(/<[^>]*>/g, '').trim();
                if (title.length < 5 || seen.has(title)) continue;
                seen.add(title);
                results.push({ title, url, snippet: '', source: '去哪儿旅行' });
                count++;
            }
            const descMatches = [...html.matchAll(descRegex)].map(m => m[1].trim()).filter(t => t.length > 30);
            results.forEach((r, i) => {
                if (descMatches[i]) r.snippet = descMatches[i].substring(0, 120) + '...';
            });
            return results;
        }
    },
    dianping: {
        name: '大众点评',
        url: (q, cat) => {
            const catMap = { food: 'ch10', transport: 'ch15', attraction: 'ch11' };
            const c = catMap[cat] || 'ch10';
            return `https://www.dianping.com/search/keyword/2/10_${encodeURIComponent(q)}`;
        },
        extract: (html, query) => {
            const results = [];
            const titleRegex = /<a[^>]*class="[^"]*tit[^"]*"[^>]*>([^<]*)</gi;
            const addrRegex = /<span[^>]*class="[^"]*addr[^"]*"[^>]*>([^<]*)</gi;
            let match;
            let count = 0;
            while ((match = titleRegex.exec(html)) !== null && count < 5) {
                const title = match[1].replace(/<[^>]*>/g, '').trim();
                if (title.length < 3) continue;
                results.push({ title, url: 'https://www.dianping.com', snippet: '', source: '大众点评' });
                count++;
            }
            const addrs = [...html.matchAll(addrRegex)].map(m => m[1].trim()).filter(a => a.length > 5);
            results.forEach((r, i) => {
                if (addrs[i]) r.snippet = '地址: ' + addrs[i].substring(0, 80);
            });
            return results;
        }
    }
};

const CATEGORY_SOURCES = {
    attraction: ['qunar', 'bing'],
    food: ['dianping', 'qunar', 'bing'],
    transport: ['qunar', 'bing']
};

async function fetchWithTimeout(url, timeout = 5000) {
    try {
        const response = await axios.get(url, {
            timeout,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
            },
            maxRedirects: 3
        });
        return response.data;
    } catch (err) {
        return null;
    }
}

app.get('/api/search', async (req, res) => {
    const { q, category = 'attraction' } = req.query;
    if (!q || q.trim().length === 0) {
        return res.status(400).json({ error: '搜索关键词不能为空' });
    }

    const query = q.trim();
    const sources = CATEGORY_SOURCES[category] || ['bing'];
    const results = [];
    const seenUrls = new Set();

    for (const sourceKey of sources) {
        if (results.length >= 8) break;
        const config = SEARCH_CONFIG[sourceKey];
        if (!config) continue;

        const url = config.url(query, category);
        const html = await fetchWithTimeout(url);

        if (html) {
            const items = config.extract(html, query);
            for (const item of items) {
                if (!seenUrls.has(item.url) && item.title && item.title.length > 2) {
                    seenUrls.add(item.url);
                    results.push(item);
                }
            }
        }
    }

    if (results.length === 0) {
        return res.json([{
            title: `搜索"${query}"`,
            url: `https://www.google.com/search?q=${encodeURIComponent(query + ' 成都')}`,
            snippet: '未找到相关结果，试试其他关键词',
            source: 'Google'
        }]);
    }

    res.json(results);
});

app.listen(PORT, '0.0.0.0', () => {
    console.log('============================================================');
    console.log('  成都旅游指南 Web 服务已启动');
    console.log(`  访问地址: http://localhost:${PORT}`);
    console.log(`  后台管理: http://localhost:${PORT}/admin.html`);
    console.log(`  局域网访问: http://<你的IP>:${PORT}`);
    console.log('============================================================');
});
