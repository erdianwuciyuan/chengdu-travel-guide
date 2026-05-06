const path = require('path');
const fs = require('fs');

const isGlitch = !!process.env.PROJECT_DIR;
const useTurso = !!process.env.TURSO_DATABASE_URL;

const DATA_DIR = isGlitch
    ? path.join(process.env.PROJECT_DIR, '.data')
    : path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'chengdu.db');

let db = null;
let client = null;

if (useTurso) {
    const { createClient } = require('@libsql/client');
    const authToken = process.env.TURSO_AUTH_TOKEN;
    client = createClient({
        url: process.env.TURSO_DATABASE_URL,
        authToken: authToken || undefined
    });
    console.log('使用 Turso 云端数据库初始化...');
} else {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const Database = require('better-sqlite3');
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    console.log('使用本地 SQLite 数据库初始化...');
}

console.log('正在初始化数据库...');

const createSQL = `
    DROP TABLE IF EXISTS attractions;
    CREATE TABLE attractions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        image_url TEXT,
        category TEXT NOT NULL,
        rating REAL DEFAULT 0,
        location TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`;

if (useTurso) {
    client.execute(createSQL);
} else {
    db.exec(createSQL);
}

console.log('表创建成功，正在插入种子数据...');

const seedData = [
    // 景点推荐
    {
        name: '宽窄巷子',
        description: '宽窄巷子是成都最具代表性的历史文化街区，由宽巷子、窄巷子、井巷子三条平行排列的老街组成。这里保存着明清时期的川西民居建筑风格，青砖灰瓦、四合院门楼，尽显古蜀韵味。巷内汇聚了众多特色小吃、茶馆、文创店铺，是体验老成都生活的绝佳去处。夜晚灯火阑珊时，更有一番风情。',
        image_url: '/images/kuanzhai.jpg',
        category: 'attraction',
        rating: 4.6,
        location: '成都市青羊区长顺街附近'
    },
    {
        name: '成都大熊猫繁育研究基地',
        description: '成都大熊猫繁育研究基地是全球最大的大熊猫人工繁育科研机构，这里绿竹成荫，模拟大熊猫野生生态环境。游客可以近距离观赏大熊猫憨态可掬的生活姿态，尤其是月亮产房和太阳产房，经常能看到萌萌的熊猫宝宝。建议上午前往，此时熊猫最为活跃。基地内还有小熊猫、孔雀等动物。',
        image_url: 'https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?w=600&h=400&fit=crop',
        category: 'attraction',
        rating: 4.8,
        location: '成都市成华区外北熊猫大道1375号'
    },
    {
        name: '锦里古街',
        description: '锦里古街毗邻武侯祠，是西蜀历史上最古老的街道之一，被誉为"成都版清明上河图"。青石板路蜿蜒曲折，两旁是明清风格的仿古建筑，茶楼、酒肆、戏院、手工艺品店林立。夜幕降临时，大红灯笼高高挂起，仿佛穿越回三国时代。这里是品尝成都美食、购买伴手礼的好去处。',
        image_url: '/images/jinli.jpg',
        category: 'attraction',
        rating: 4.5,
        location: '成都市武侯区武侯祠大街231号'
    },
    {
        name: '杜甫草堂',
        description: '杜甫草堂是中国唐代伟大诗人杜甫在成都时的故居。公元759年，杜甫为避"安史之乱"来到成都，在浣花溪畔营建草堂，写下了《茅屋为秋风所破歌》等著名诗篇。如今的草堂是典型的川西民居风格，园林布局精巧，梅园、竹园、楠木园错落有致，是文人墨客追忆诗圣、品味唐风的好去处。',
        image_url: '/images/dufu.jpg',
        category: 'attraction',
        rating: 4.4,
        location: '成都市青羊区青华路37号'
    },
    {
        name: '武侯祠',
        description: '武侯祠是中国唯一的君臣合祀祠庙，由汉昭烈庙、武侯祠、三义庙组成，是纪念诸葛亮、刘备、关羽、张飞等蜀汉英雄的圣地。祠内古柏参天，红墙竹影交相辉映，是摄影爱好者的天堂。作为三国文化的重要载体，武侯祠承载着成都深厚的历史文化底蕴。',
        image_url: '/images/wuhouci.jpg',
        category: 'attraction',
        rating: 4.3,
        location: '成都市武侯区武侯祠大街231号'
    },
    {
        name: '青城山',
        description: '青城山是世界文化遗产、国家重点风景名胜区，被誉为"青城天下幽"。前山以道教文化为主，宫观庙宇掩映于苍翠林木之中，道教古韵悠长；后山则是徒步探险胜地，溪流瀑布、古木参天。山间空气清新宜人，是避暑养生的绝佳之地，也是金庸小说中"青城派"的原型地。',
        image_url: '/images/qingchengshan.jpg',
        category: 'attraction',
        rating: 4.7,
        location: '成都市都江堰市青城山镇'
    },
    {
        name: '都江堰景区',
        description: '都江堰是全世界迄今为止年代最久远、唯一留存且仍在使用的宏大水利工程，由秦国蜀郡太守李冰父子于公元前256年建造。这项伟大的工程巧妙地利用鱼嘴分水堤、飞沙堰溢洪道、宝瓶口引水口三大主体工程，实现了防洪、灌溉、航运的综合功能，造就了"天府之国"的繁荣。2000年被列入世界遗产名录。',
        image_url: '/images/dujiangyan.jpg',
        category: 'attraction',
        rating: 4.6,
        location: '成都市都江堰市公园路'
    },

    // 美食指南
    {
        name: '龙抄手（春熙路总店）',
        description: '龙抄手是成都老字号小吃店，创建于1940年代，因创始人姓龙而得名。其抄手（馄饨）皮薄馅嫩、汤鲜味美，红油抄手是招牌，辣而不燥、香气扑鼻。店内还有担担面、赖汤圆、珍珠元子等经典川味小吃，环境古色古香，是体验成都小吃文化的必去之地。',
        image_url: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=600&h=400&fit=crop',
        category: 'food',
        rating: 4.3,
        location: '成都市锦江区城守街23号'
    },
    {
        name: '玉林串串香',
        description: '串串香是成都人对火锅的平民化演绎，将各种食材穿在竹签上，食客自选后交给店家涮煮。玉林串串香是串串香界的"扛把子"，菜品种类繁多，牛肉嫩滑、毛肚爽脆、各种蔬菜新鲜。吃法豪迈，按签子数量结账，人均四五十元就能吃到扶墙出，是深夜撸串的不二之选。',
        image_url: '/images/chuanchuan.jpg',
        category: 'food',
        rating: 4.5,
        location: '成都市武侯区玉林路'
    },
    {
        name: '大龙燚火锅（玉林路店）',
        description: '大龙燚是成都本土知名火锅品牌，"燚"字四火，寓意生意红火。其锅底采用正宗郫县豆瓣搭配多种香料熬制，麻辣鲜香、回味悠长。招牌菜包括麻辣牛肉（裹满辣椒面的鲜嫩牛肉）、鲜毛肚、天味香肠等。九宫格设计让食材涮煮更有仪式感，是感受成都火锅文化的首选。',
        image_url: '/images/hotpot.jpg',
        category: 'food',
        rating: 4.6,
        location: '成都市武侯区玉林路85号'
    },
    {
        name: '夫妻肺片（锦里店）',
        description: '夫妻肺片是四川经典凉菜，起源于成都街头。虽名为"肺片"，实则以牛头皮、牛心、牛舌、牛筋等为原料，切成薄片后拌以红油、花椒面、芝麻等调料。色泽红亮、麻辣鲜香、软糯爽滑。锦里店的肺片选料更加精细，环境也更有成都特色，是必尝的川菜代表之一。',
        image_url: '/images/feipian.jpg',
        category: 'food',
        rating: 4.4,
        location: '成都市武侯区锦里古街'
    },
    {
        name: '鹤鸣茶社（人民公园）',
        description: '鹤鸣茶社始建于1923年，是成都最具代表性的老茶馆。竹椅、木桌、盖碗茶，配上掏耳朵的"舒耳郎"，构成最地道的成都慢生活。点一杯2元的花茶或3元的竹叶青，可以坐一下午，看看来来往往的成都人，听听麻将声，感受这座城市最市井、最悠闲的一面。这里是解锁成都生活方式的钥匙。',
        image_url: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600&h=400&fit=crop',
        category: 'food',
        rating: 4.2,
        location: '成都市青羊区人民公园内'
    },

    // 交通贴士
    {
        name: '成都双流国际机场大巴',
        description: '双流机场距市中心约16公里，机场大巴线路丰富。1号线至市中心人民南路，票价15元，车程约50分钟；2号线至成都东站，票价12元；夜间线路至火车北站。运营时间约为首班06:00，末班22:00，航班高峰期滚动发车。T2航站楼到达后，可在3号门外乘坐。',
        image_url: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=600&h=400&fit=crop',
        category: 'transport',
        rating: 4.0,
        location: '成都双流国际机场'
    },
    {
        name: '成都地铁1号线攻略',
        description: '地铁1号线是成都南北主干线，连接成都北站至科学城。热门站点包括：文殊院站（可达文殊坊）、骡马市站（天府广场附近）、天府广场站（成都市中心）、锦城广场站（可达锦城湖公园）。高峰时段约7:30-9:00、17:30-19:30，建议错峰出行。1号线与2号线在天府广场站换乘。',
        image_url: 'https://images.unsplash.com/photo-1580974511815-01b5f07e3d8e?w=600&h=400&fit=crop',
        category: 'transport',
        rating: 4.3,
        location: '成都地铁1号线'
    },
    {
        name: '天府国际机场交通指南',
        description: '天府机场位于简阳市，距市中心约50公里，是成都最新的4F级国际机场。机场大巴至春熙路票价25元，车程约70分钟；地铁18号线直达天府机场，半小时可到城区；城际列车可直达重庆、贵阳等地。T1航站楼为国际出发，T2为国内出发，需注意别走错。',
        image_url: 'https://images.unsplash.com/photo-1529074963764-98f45c47344b?w=600&h=400&fit=crop',
        category: 'transport',
        rating: 4.1,
        location: '成都天府国际机场'
    }
];

const insertSQL = `
    INSERT INTO attractions (name, description, image_url, category, rating, location)
    VALUES (?, ?, ?, ?, ?, ?)
`;

for (const item of seedData) {
    const args = [item.name, item.description, item.image_url, item.category, item.rating, item.location];
    if (useTurso) {
        client.execute({ sql: insertSQL, args });
    } else {
        db.prepare(insertSQL).run(...args);
    }
}

const count = useTurso
    ? client.execute('SELECT COUNT(*) as count FROM attractions')
    : db.prepare('SELECT COUNT(*) as count FROM attractions').get();

const total = useTurso ? count.rows[0][0] : count.count;
console.log(`\n数据库初始化完成！共插入 ${total} 条数据。`);
console.log(`  - 景点推荐: ${seedData.filter(x => x.category === 'attraction').length} 条`);
console.log(`  - 美食指南: ${seedData.filter(x => x.category === 'food').length} 条`);
console.log(`  - 交通贴士: ${seedData.filter(x => x.category === 'transport').length} 条`);

if (useTurso) {
    console.log('\nTurso 云端数据库初始化完成！');
} else {
    db.close();
    console.log('\n现在可以运行 npm start 启动服务了！');
}
