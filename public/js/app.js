(function() {
    'use strict';

    let allAttractions = [];
    let carouselTimer = null;
    let currentSlide = 0;

    // ========== Carousel ==========
    function initCarousel() {
        const slidesContainer = document.getElementById('carouselSlides');
        const contentContainer = document.getElementById('carouselContent');
        const dotsContainer = document.getElementById('carouselDots');

        carouselData.forEach((slide, index) => {
            const slideEl = document.createElement('div');
            slideEl.className = `carousel-slide${index === 0 ? ' active' : ''}`;
            slideEl.innerHTML = `<img src="${slide.image}" alt="${slide.title}">`;
            slidesContainer.appendChild(slideEl);

            const dot = document.createElement('div');
            dot.className = `carousel-dot${index === 0 ? ' active' : ''}`;
            dot.addEventListener('click', () => goToSlide(index));
            dotsContainer.appendChild(dot);
        });

        updateCarouselContent(0);

        document.getElementById('carouselPrev').addEventListener('click', prevSlide);
        document.getElementById('carouselNext').addEventListener('click', nextSlide);

        const carouselEl = document.getElementById('mainCarousel');
        carouselEl.addEventListener('mouseenter', () => clearInterval(carouselTimer));
        carouselEl.addEventListener('mouseleave', startCarouselTimer);

        startCarouselTimer();
    }

    function startCarouselTimer() {
        clearInterval(carouselTimer);
        carouselTimer = setInterval(nextSlide, 5000);
    }

    function goToSlide(index) {
        const slides = document.querySelectorAll('.carousel-slide');
        const dots = document.querySelectorAll('.carousel-dot');

        slides[currentSlide].classList.remove('active');
        dots[currentSlide].classList.remove('active');

        currentSlide = (index + carouselData.length) % carouselData.length;

        slides[currentSlide].classList.add('active');
        dots[currentSlide].classList.add('active');

        updateCarouselContent(currentSlide);
        startCarouselTimer();
    }

    function nextSlide() {
        goToSlide(currentSlide + 1);
    }

    function prevSlide() {
        goToSlide(currentSlide - 1);
    }

    function updateCarouselContent(index) {
        const slide = carouselData[index];
        const content = document.getElementById('carouselContent');
        content.innerHTML = `
            <span class="carousel-tag">${slide.tag}</span>
            <h1 class="carousel-title">${slide.title}</h1>
            <p class="carousel-subtitle">${slide.subtitle}</p>
        `;
    }

    // ========== Navigation ==========
    function initNavigation() {
        const navLinks = document.querySelectorAll('.nav-link[data-section]');
        const sections = ['attractions', 'food', 'transport'];

        function updateActiveLink() {
            const scrollY = window.scrollY;
            const windowHeight = window.innerHeight;

            sections.forEach(section => {
                const el = document.getElementById(section);
                if (!el) return;

                const top = el.offsetTop - 100;
                const bottom = top + el.offsetHeight;

                const link = document.querySelector(`.nav-link[data-section="${section}"]`);
                if (link) {
                    if (scrollY >= top && scrollY < bottom) {
                        link.classList.add('active');
                    } else {
                        link.classList.remove('active');
                    }
                }
            });
        }

        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const sectionId = link.dataset.section;
                const section = document.getElementById(sectionId);
                if (section) {
                    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        });

        window.addEventListener('scroll', updateActiveLink);
        updateActiveLink();
    }

    // ========== Back to Top ==========
    function initBackToTop() {
        const btn = document.getElementById('backToTop');

        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                btn.classList.add('visible');
            } else {
                btn.classList.remove('visible');
            }
        });

        btn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // ========== API & Data ==========
    async function fetchAttractions(category = null) {
        try {
            let url = '/api/attractions';
            if (category && category !== 'all') {
                url += `?category=${category}`;
            }
            const response = await fetch(url);
            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || '加载数据失败');
            }
            return await response.json();
        } catch (err) {
            showToast(err.message, 'error');
            return [];
        }
    }

    async function fetchOnlineResults(query, category) {
        try {
            const url = `/api/search?q=${encodeURIComponent(query)}&category=${category}`;
            const response = await fetch(url);
            if (!response.ok) return [];
            return await response.json();
        } catch (err) {
            return [];
        }
    }

    // ========== Rendering ==========
    function getCategoryLabel(category) {
        const labels = {
            attraction: '景点',
            food: '美食',
            transport: '交通'
        };
        return labels[category] || category;
    }

    function getCategoryIcon(category) {
        const icons = {
            attraction: 'fa-landmark',
            food: 'fa-utensils',
            transport: 'fa-subway'
        };
        return icons[category] || 'fa-star';
    }

    function generateStars(rating) {
        const full = Math.floor(rating);
        const half = rating % 1 >= 0.5;
        let stars = '';
        for (let i = 0; i < 5; i++) {
            if (i < full) {
                stars += '<i class="fas fa-star"></i>';
            } else if (i === full && half) {
                stars += '<i class="fas fa-star-half-alt"></i>';
            } else {
                stars += '<i class="far fa-star"></i>';
            }
        }
        return stars;
    }

    function createCard(item) {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.id = item.id;
        card.dataset.category = item.category;

        const desc = item.description || '';
        const shortDesc = desc.length > 80 ? desc.substring(0, 80) + '...' : desc;

        card.innerHTML = `
            <div class="card-image">
                <img src="${item.image_url || 'https://images.unsplash.com/photo-1517154421773-0529f29ea451?w=600&h=400&fit=crop'}" alt="${item.name}" onerror="this.src='https://images.unsplash.com/photo-1517154421773-0529f29ea451?w=600&h=400&fit=crop'">
                <span class="card-category">${getCategoryLabel(item.category)}</span>
            </div>
            <div class="card-content">
                <h3 class="card-title">${item.name}</h3>
                <div class="card-location">
                    <i class="fas fa-map-marker-alt"></i>
                    ${item.location || '成都'}
                </div>
                <div class="card-rating">
                    <span class="rating-stars">${generateStars(item.rating)}</span>
                    <span class="rating-value">${item.rating.toFixed(1)}</span>
                </div>
                <p class="card-desc">${shortDesc}</p>
            </div>
            <div class="card-footer">
                <span class="card-action">查看详情 <i class="fas fa-arrow-right"></i></span>
            </div>
        `;

        card.addEventListener('click', () => {
            openModal(item);
        });
        return card;
    }

    function renderCards(items, containerId) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';

        if (items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon"><i class="fas fa-inbox"></i></div>
                    <h3>暂无数据</h3>
                    <p>该分类下暂无内容</p>
                </div>
            `;
            return;
        }

        items.forEach((item, index) => {
            const card = createCard(item);
            card.style.opacity = '0';
            card.style.animationDelay = `${index * 0.08}s`;
            card.classList.add('animate-in');
            container.appendChild(card);
        });
    }

    function renderOnlineCards(items, containerId) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';

        const banner = document.createElement('div');
        banner.className = 'online-results-banner';
        banner.innerHTML = '<i class="fas fa-globe"></i> 网络搜索结果 <span class="online-results-count">' + items.length + ' 条</span>';
        container.appendChild(banner);

        items.forEach((item, index) => {
            const card = document.createElement('div');
            card.className = 'card online-card';
            card.style.opacity = '0';
            card.style.animationDelay = `${index * 0.08}s`;
            card.classList.add('animate-in');

            const sourceIcon = {
                'Bing': '<i class="fab fa-microsoft"></i>',
                '去哪儿旅行': '<i class="fas fa-plane"></i>',
                '大众点评': '<i class="fas fa-utensils"></i>',
                'Google': '<i class="fab fa-google"></i>'
            }[item.source] || '<i class="fas fa-link"></i>';

            card.innerHTML = `
                <div class="card-image online-card-image">
                    <img src="https://source.unsplash.com/600x400/?${encodeURIComponent(item.title)}" alt="${item.title}" onerror="this.style.display='none'">
                    <span class="card-category online-source-tag">
                        ${sourceIcon} ${item.source}
                    </span>
                </div>
                <div class="card-content">
                    <h3 class="card-title">${item.title}</h3>
                    <p class="card-desc">${item.snippet || '点击查看详情'}</p>
                </div>
                <div class="card-footer">
                    <a href="${item.url}" target="_blank" rel="noopener" class="online-card-link" onclick="event.stopPropagation()">
                        查看详情 <i class="fas fa-external-link-alt"></i>
                    </a>
                </div>
            `;

            container.appendChild(card);
        });
    }

    // ========== Modal ==========
    function openModal(item) {
        document.getElementById('modalImage').src = item.image_url || 'https://images.unsplash.com/photo-1517154421773-0529f29ea451?w=800&h=500&fit=crop';
        document.getElementById('modalTitle').textContent = item.name;
        document.getElementById('modalLocation').textContent = item.location || '成都';
        document.getElementById('modalCategory').textContent = getCategoryLabel(item.category);
        document.getElementById('modalStars').innerHTML = generateStars(item.rating);
        document.getElementById('modalRating').textContent = item.rating.toFixed(1);
        document.getElementById('modalDesc').textContent = item.description || '暂无详细描述';

        document.getElementById('modalOverlay').classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        document.getElementById('modalOverlay').classList.remove('active');
        document.body.style.overflow = '';
    }

    function initModal() {
        document.getElementById('modalClose').addEventListener('click', closeModal);
        document.getElementById('modalOverlay').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                closeModal();
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeModal();
        });
    }

    // ========== Search & Filter ==========
    let searchState = {
        attraction: { query: '', activeFilter: 'all' },
        food: { query: '', activeFilter: 'all' },
        transport: { query: '', activeFilter: 'all' }
    };

    function setupSearch(inputId, cardsId, category) {
        const input = document.getElementById(inputId);
        if (!input) return;

        input.addEventListener('input', debounce(async () => {
            const query = input.value.trim().toLowerCase();
            searchState[category].query = query;
            await filterAndRenderCards(cardsId, category, query);
        }, 400));

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const query = input.value.trim().toLowerCase();
                searchState[category].query = query;
                input.blur();
                filterAndRenderCards(cardsId, category, query);
            }
        });
    }

    async function filterAndRenderCards(cardsId, category, query) {
        const activeFilter = searchState[category].activeFilter;

        const filtered = allAttractions.filter(item => {
            const matchCategory = activeFilter === 'all' || item.category === activeFilter;
            const matchQuery = !query ||
                item.name.toLowerCase().includes(query) ||
                (item.description && item.description.toLowerCase().includes(query)) ||
                (item.location && item.location.toLowerCase().includes(query));
            return matchCategory && matchQuery;
        });

        if (filtered.length > 0 || !query) {
            renderCards(filtered, cardsId);
        } else {
            const container = document.getElementById(cardsId);
            container.innerHTML = `
                <div class="loading-spinner" style="grid-column: 1 / -1;">
                    <div class="spinner"></div>
                    <p style="margin-top:12px;opacity:0.7;">正在搜索网络资源...</p>
                </div>
            `;

            const onlineResults = await fetchOnlineResults(query, category);

            if (onlineResults.length > 0) {
                renderOnlineCards(onlineResults, cardsId);
            } else {
                container.innerHTML = `
                    <div class="empty-state" style="grid-column: 1 / -1;">
                        <div class="empty-state-icon"><i class="fas fa-search"></i></div>
                        <h3>未找到"${query}"相关结果</h3>
                        <p>试试其他关键词，或检查网络连接</p>
                    </div>
                `;
            }
        }
    }

    function setupTabs(containerId, cardsId, category) {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.addEventListener('click', (e) => {
            const tab = e.target.closest('.module-tab');
            if (!tab) return;

            container.querySelectorAll('.module-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const filter = tab.dataset.filter;
            searchState[category].activeFilter = filter;
            filterAndRenderCards(cardsId, category, searchState[category].query);
        });
    }

    function getCurrentSearchQuery(cardsId) {
        const searchInputMap = {
            attractionCards: 'attractionSearch',
            foodCards: 'foodSearch',
            transportCards: 'transportSearch'
        };
        const inputId = searchInputMap[cardsId];
        if (!inputId) return '';
        const input = document.getElementById(inputId);
        return input ? input.value.trim().toLowerCase() : '';
    }

    function debounce(fn, delay) {
        let timer;
        return function(...args) {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), delay);
        };
    }

    // ========== Toast ==========
    function showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast${type === 'error' ? ' error' : ''}`;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // ========== Init ==========
    async function init() {
        initCarousel();
        initNavigation();
        initBackToTop();
        initModal();

        allAttractions = await fetchAttractions();

        if (allAttractions.length > 0) {
            renderCards(allAttractions.filter(a => a.category === 'attraction'), 'attractionCards');
            renderCards(allAttractions.filter(a => a.category === 'food'), 'foodCards');
            renderCards(allAttractions.filter(a => a.category === 'transport'), 'transportCards');
        }

        setupSearch('attractionSearch', 'attractionCards', 'attraction');
        setupSearch('foodSearch', 'foodCards', 'food');
        setupSearch('transportSearch', 'transportCards', 'transport');

        setupTabs('attractionTabs', 'attractionCards', 'attraction');
        setupTabs('foodTabs', 'foodCards', 'food');
        setupTabs('transportTabs', 'transportCards', 'transport');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
