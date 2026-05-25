function openTab(tabId, event) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    event.currentTarget.classList.add('active');
}

function togglePass(id, element) {
    const input = document.getElementById(id);
    if (input.type === 'password') {
        input.type = 'text';
        element.textContent = 'Hide';
    } else {
        input.type = 'password';
        element.textContent = 'Show';
    }
}

const cityMap = {
    'Ukraine': ['Kyiv', 'Lviv', 'Odessa', 'Chernivtsi'],
    'USA': ['New York', 'Los Angeles', 'Chicago']
};

function updateCities() {
    const country = document.getElementById('country').value;
    const citySelect = document.getElementById('city');
    citySelect.innerHTML = '<option value="">Select city</option>';
    
    if (country) {
        citySelect.disabled = false;
        cityMap[country].forEach(city => {
            let opt = document.createElement('option');
            opt.value = city;
            opt.textContent = city;
            citySelect.appendChild(opt);
        });
    } else {
        citySelect.disabled = true;
    }
}

const showNotification = (msg, isError = false) => {
    const notif = document.getElementById('notification');
    notif.textContent = msg;
    if (isError) {
        notif.classList.add('error');
    } else {
        notif.classList.remove('error');
    }
    notif.classList.remove('hidden');
    setTimeout(() => notif.classList.add('hidden'), 3000);
};

function validateField(el, condition, errorMsg) {
    const errorSpan = el.closest('.form-group').querySelector('.error-msg');
    if (condition) {
        el.classList.add('valid');
        el.classList.remove('invalid');
        errorSpan.textContent = '';
        return true;
    } else {
        el.classList.add('invalid');
        el.classList.remove('valid');
        errorSpan.textContent = errorMsg;
        return false;
    }
}

document.getElementById('signupForm').addEventListener('submit', function(e) {
    e.preventDefault(); 
    let valid = true;

    valid &= validateField(document.getElementById('firstName'), 
        firstName.value.length >= 3 && firstName.value.length <= 15, "3-15 characters required");
    valid &= validateField(document.getElementById('lastName'), 
        lastName.value.length >= 3 && lastName.value.length <= 15, "3-15 characters required");

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    valid &= validateField(document.getElementById('signupEmail'), 
        emailRegex.test(signupEmail.value), "Invalid email format");

    valid &= validateField(document.getElementById('signupPassword'), 
        signupPassword.value.length >= 6, "Minimum 6 characters");
    valid &= validateField(document.getElementById('confirmPassword'), 
        confirmPassword.value === signupPassword.value && confirmPassword.value !== '', "Passwords do not match");

    const phoneRegex = /^\+380\d{9}$/;
    valid &= validateField(document.getElementById('phone'), 
        phoneRegex.test(phone.value), "Format: +380XXXXXXXXX");

    const bDate = new Date(document.getElementById('birthDate').value);
    const today = new Date();
    const age = today.getFullYear() - bDate.getFullYear();
    if (!birthDate.value || bDate > today) {
        valid &= validateField(birthDate, false, "Invalid date");
    } else if (age < 12) {
        valid &= validateField(birthDate, false, "Must be 12+ years old");
    } else {
        valid &= validateField(birthDate, true);
    }

    ['sex', 'country', 'city'].forEach(id => {
        const el = document.getElementById(id);
        valid &= validateField(el, el.value !== '', "Please select an option");
    });

    if (valid) {
        showNotification("Registration Successful!"); 
        this.reset();
        document.querySelectorAll('input, select').forEach(el => el.classList.remove('valid'));
        
        const showBtns = document.querySelectorAll('#signupForm .eye-icon');
        showBtns.forEach(btn => btn.textContent = 'Show');
        document.getElementById('signupPassword').type = 'password';
        document.getElementById('confirmPassword').type = 'password';

        document.querySelectorAll('.tab-btn')[1].click(); 
    }
});

document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    let valid = true;
    valid &= validateField(document.getElementById('loginUser'), loginUser.value.trim() !== '', "Username required");
    valid &= validateField(document.getElementById('loginPassword'), loginPassword.value.length >= 6, "Min 6 characters");

    if (valid) {
        const username = document.getElementById('loginUser').value;
        localStorage.setItem('user', username);
        this.reset();
        document.querySelectorAll('input').forEach(el => el.classList.remove('valid'));
        
        const loginShowBtn = document.querySelector('#loginForm .eye-icon');
        loginShowBtn.textContent = 'Show';
        document.getElementById('loginPassword').type = 'password';

        checkAuth();
        showNotification(`Ласкаво просимо, ${username}!`);
    }
});


const state = {
    users: [],
    favorites: JSON.parse(localStorage.getItem('favorites')) || [],
    currentPage: 1,
    loadedPages: [1],
    isLoading: false,
    filters: {
        search: '', ageMin: '', ageMax: '', yearMin: '', yearMax: '', sort: 'none', friendsOnly: false
    }
};

const els = {
    authSection: document.getElementById('auth-section'),
    appSection: document.getElementById('app-section'),
    logoutBtn: document.getElementById('logout-btn'),
    usersGrid: document.getElementById('users-grid'),
    loader: document.getElementById('loader'),
    sentinel: document.getElementById('sentinel'),
    searchInput: document.getElementById('search'),
    sortSelect: document.getElementById('sort'),
    ageMinInput: document.getElementById('age-min'),
    ageMaxInput: document.getElementById('age-max'),
    yearMinInput: document.getElementById('year-min'),
    yearMaxInput: document.getElementById('year-max'),
    resetBtn: document.getElementById('reset-btn'),
    friendsOnlyCheckbox: document.getElementById('friends-only'),
    paginationPages: document.getElementById('pagination-pages')
};

const filterUsers = (users, filters) => {
    return users.filter(user => {
        const fullName = `${user.name.first} ${user.name.last}`.toLowerCase();
        const searchStr = filters.search.toLowerCase();
        const birthYear = new Date(user.dob.date).getFullYear();

        const matchSearch = fullName.includes(searchStr) || 
                            user.email.toLowerCase().includes(searchStr) || 
                            user.location.city.toLowerCase().includes(searchStr) ||
                            user.location.country.toLowerCase().includes(searchStr);
        
        const matchAgeMin = !filters.ageMin || user.dob.age >= parseInt(filters.ageMin);
        const matchAgeMax = !filters.ageMax || user.dob.age <= parseInt(filters.ageMax);
        const matchYearMin = !filters.yearMin || birthYear >= parseInt(filters.yearMin);
        const matchYearMax = !filters.yearMax || birthYear <= parseInt(filters.yearMax);

        return matchSearch && matchAgeMin && matchAgeMax && matchYearMin && matchYearMax;
    });
};

const sortUsers = (users, sortType) => {
    const sorted = [...users];
    switch (sortType) {
        case 'name-asc': return sorted.sort((a, b) => a.name.first.localeCompare(b.name.first));
        case 'name-desc': return sorted.sort((a, b) => b.name.first.localeCompare(a.name.first));
        case 'age-asc': return sorted.sort((a, b) => a.dob.age - b.dob.age);
        case 'age-desc': return sorted.sort((a, b) => b.dob.age - a.dob.age);
        case 'reg-asc': return sorted.sort((a, b) => new Date(a.registered.date) - new Date(b.registered.date));
        case 'reg-desc': return sorted.sort((a, b) => new Date(b.registered.date) - new Date(a.registered.date));
        default: return sorted;
    }
};

const debounce = (func, delay) => {
    let timeoutId;
    return (...args) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => { func.apply(null, args); }, delay);
    };
};

const updateURL = () => {
    const params = new URLSearchParams();
    if (state.filters.search) params.set('search', state.filters.search);
    if (state.filters.ageMin) params.set('ageMin', state.filters.ageMin);
    if (state.filters.ageMax) params.set('ageMax', state.filters.ageMax);
    if (state.filters.yearMin) params.set('yearMin', state.filters.yearMin);
    if (state.filters.yearMax) params.set('yearMax', state.filters.yearMax);
    if (state.filters.sort !== 'none') params.set('sort', state.filters.sort);
    if (state.filters.friendsOnly) params.set('friends', 'true');
    
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    history.pushState(null, '', newUrl);
};

const readURLParams = () => {
    const params = new URLSearchParams(window.location.search);
    state.filters.search = params.get('search') || '';
    state.filters.ageMin = params.get('ageMin') || '';
    state.filters.ageMax = params.get('ageMax') || '';
    state.filters.yearMin = params.get('yearMin') || '';
    state.filters.yearMax = params.get('yearMax') || '';
    state.filters.sort = params.get('sort') || 'none';
    state.filters.friendsOnly = params.get('friends') === 'true';

    els.searchInput.value = state.filters.search;
    els.ageMinInput.value = state.filters.ageMin;
    els.ageMaxInput.value = state.filters.ageMax;
    els.yearMinInput.value = state.filters.yearMin;
    els.yearMaxInput.value = state.filters.yearMax;
    els.sortSelect.value = state.filters.sort;
    els.friendsOnlyCheckbox.checked = state.filters.friendsOnly;
};

const updatePaginationUI = () => {
    els.paginationPages.innerHTML = '';
    state.loadedPages.forEach((page, index) => {
        const span = document.createElement('span');
        span.className = `page-number ${page === state.currentPage ? 'active' : ''}`;
        span.textContent = page;
        
        span.onclick = () => {
            if (page !== state.currentPage && !state.filters.friendsOnly) {
                state.currentPage = page;
                state.users = [];
                state.loadedPages = [page];
                els.usersGrid.innerHTML = '';
                fetchUsers();
                document.querySelector('.content').scrollTo(0, 0);
            }
        };

        els.paginationPages.appendChild(span);
        if (index !== state.loadedPages.length - 1) {
            els.paginationPages.appendChild(document.createTextNode(', '));
        }
    });
};

const renderCards = (append = false) => {
    if (!append) els.usersGrid.innerHTML = '';
    
    const baseArray = state.filters.friendsOnly ? state.favorites : state.users;
    let processedUsers = filterUsers(baseArray, state.filters);
    processedUsers = sortUsers(processedUsers, state.filters.sort);
    
    if (processedUsers.length === 0 && !state.isLoading) {
        els.usersGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #777;">Користувачів не знайдено.</p>';
        return;
    }

    const fragment = document.createDocumentFragment();
    processedUsers.forEach(user => {
        if (document.getElementById(user.login.uuid)) return;

        const isFav = state.favorites.some(fav => fav.login.uuid === user.login.uuid);
        const birthYear = new Date(user.dob.date).getFullYear();
        const regDate = new Date(user.registered.date).toLocaleDateString();
        
        const card = document.createElement('div');
        card.className = 'user-card';
        card.id = user.login.uuid;
        
        card.innerHTML = `
            <div class="card-header"></div>
            <img class="card-img" src="${user.picture.large}" alt="photo">
            <div class="card-body">
                <div class="card-name">${user.name.first} ${user.name.last}</div>
                <div class="card-info">
                    Вік: ${user.dob.age} (${birthYear} р.н.)<br>
                    Локація: ${user.location.city}, ${user.location.country}<br>
                    Телефон: ${user.phone}<br>
                    Email: ${user.email}<br>
                    Зареєстрований: ${regDate}
                </div>
            </div>
            <button class="fav-btn ${isFav ? 'active' : ''}" data-id="${user.login.uuid}">
                ${isFav ? 'Друзі' : 'Додати в друзі'}
            </button>
        `;
        fragment.appendChild(card);
    });
    
    els.usersGrid.appendChild(fragment);
};

const fetchUsers = async () => {
    if (state.isLoading || state.filters.friendsOnly) return;
    state.isLoading = true;
    els.loader.classList.remove('hidden');

    try {
        const response = await fetch(`https://randomuser.me/api/?results=30&page=${state.currentPage}&seed=lab10`);
        if (!response.ok) throw new Error(`Помилка HTTP: ${response.status}`);
        
        const data = await response.json();
        state.users = [...state.users, ...data.results];
        
        if (!state.loadedPages.includes(state.currentPage)) {
            state.loadedPages.push(state.currentPage);
        }
        
        updatePaginationUI();
        renderCards(true);
        
        const processedUsers = filterUsers(state.users, state.filters);
        if (processedUsers.length === 0 && state.currentPage < 10) { 
            state.isLoading = false;
            els.loader.classList.add('hidden');
            state.currentPage++;
            fetchUsers();
        }

    } catch (error) {
        showNotification('Помилка завантаження даних. Перевірте підключення до мережі.', true);
        console.error('Fetch error:', error);
    } finally {
        state.isLoading = false;
        els.loader.classList.add('hidden');
    }
};

const handleApplyFilters = () => {
    state.filters.search = els.searchInput.value;
    state.filters.ageMin = els.ageMinInput.value;
    state.filters.ageMax = els.ageMaxInput.value;
    state.filters.yearMin = els.yearMinInput.value;
    state.filters.yearMax = els.yearMaxInput.value;
    state.filters.sort = els.sortSelect.value;
    state.filters.friendsOnly = els.friendsOnlyCheckbox.checked;
    
    updateURL();
    
    if (state.filters.friendsOnly) {
        els.usersGrid.innerHTML = '';
        renderCards(false);
    } else {
        state.users = [];
        state.currentPage = 1;
        state.loadedPages = [];
        els.usersGrid.innerHTML = '';
        fetchUsers();
    }
};

const handleFavorite = (e) => {
    if (!e.target.classList.contains('fav-btn')) return;
    
    const id = e.target.getAttribute('data-id');
    const isFav = state.favorites.some(fav => fav.login.uuid === id);
    
    if (isFav) {
        state.favorites = state.favorites.filter(fav => fav.login.uuid !== id);
        e.target.classList.remove('active');
        e.target.textContent = 'Додати в друзі';
    } else {
        const userToAdd = state.users.find(u => u.login.uuid === id) || state.favorites.find(u => u.login.uuid === id);
        if (userToAdd) {
            state.favorites.push(userToAdd);
            e.target.classList.add('active');
            e.target.textContent = 'Друзі';
        }
    }
    
    localStorage.setItem('favorites', JSON.stringify(state.favorites));

    if (state.filters.friendsOnly) {
        handleApplyFilters();
    }
};

const setupObserver = () => {
    const scrollContainer = document.querySelector('.content');
    const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && !state.isLoading && !state.filters.friendsOnly) {
            state.currentPage++;
            fetchUsers();
        }
    }, { 
        root: scrollContainer,
        rootMargin: '100px' 
    });
    
    observer.observe(els.sentinel);
};

const checkAuth = () => {
    if (localStorage.getItem('user')) {
        els.authSection.classList.add('hidden');
        els.appSection.classList.remove('hidden');
        readURLParams();
        if (state.filters.friendsOnly) {
            renderCards(false);
        } else {
            fetchUsers();
        }
        setTimeout(setupObserver, 500);
    } else {
        els.authSection.classList.remove('hidden');
        els.appSection.classList.add('hidden');
    }
};

els.logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('user');
    state.users = [];
    state.currentPage = 1;
    state.loadedPages = [];
    els.usersGrid.innerHTML = '';
    history.pushState(null, '', window.location.pathname);
    checkAuth();
});

els.searchInput.addEventListener('input', debounce(handleApplyFilters, 600));
els.sortSelect.addEventListener('change', handleApplyFilters);
els.ageMinInput.addEventListener('input', debounce(handleApplyFilters, 600));
els.ageMaxInput.addEventListener('input', debounce(handleApplyFilters, 600));
els.yearMinInput.addEventListener('input', debounce(handleApplyFilters, 600));
els.yearMaxInput.addEventListener('input', debounce(handleApplyFilters, 600));
els.friendsOnlyCheckbox.addEventListener('change', handleApplyFilters);

els.resetBtn.addEventListener('click', () => {
    els.searchInput.value = '';
    els.ageMinInput.value = '';
    els.ageMaxInput.value = '';
    els.yearMinInput.value = '';
    els.yearMaxInput.value = '';
    els.sortSelect.value = 'none';
    els.friendsOnlyCheckbox.checked = false;
    handleApplyFilters();
});

els.usersGrid.addEventListener('click', handleFavorite);

window.addEventListener('popstate', () => {
    readURLParams();
    if (state.filters.friendsOnly) {
        els.usersGrid.innerHTML = '';
        renderCards(false);
    } else {
        els.usersGrid.innerHTML = '';
        state.users = [];
        state.currentPage = 1;
        state.loadedPages = [];
        fetchUsers();
    }
});

checkAuth();