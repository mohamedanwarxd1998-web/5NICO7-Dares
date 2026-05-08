let currentLang = localStorage.getItem('lang') || 'ar';
let isDarkTheme = localStorage.getItem('theme') !== 'light';
let seenDares = JSON.parse(localStorage.getItem('seenDares') || '[]');
let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');

const htmlRoot = document.getElementById('html-root');
const body = document.body;

const uiTranslations = {
    ar: {
        title: '<i class="fa-solid fa-fire"></i> تحديات نيكو',
        btnMain: 'أعطيني تحدي!',
        btnSub: 'Give me a Dare!',
        swipe: 'اسحب يمين/يسار للتالي <i class="fa-solid fa-arrow-right-arrow-left"></i>',
        copyPrefix: 'تحديات نيكو: ',
        modalTitle: 'المفضلة',
        diff: { "Easy": "سهل", "Medium": "متوسط", "Hard": "صعب", "PG": "للجميع", "PG-13": "١٣+", "PG13": "١٣+", "R": "للكبار" },
        cat: { "Silly": "سخيف", "Social": "اجتماعي", "Physical": "بدني", "Random": "عشوائي", "Flirty": "جريء" }
    },
    en: {
        title: '<i class="fa-solid fa-fire"></i> 5NICO7 Dares',
        btnMain: 'Give me a Dare!',
        btnSub: 'إديني تحدي!',
        swipe: 'Swipe left/right for next <i class="fa-solid fa-arrow-right-arrow-left"></i>',
        copyPrefix: '5NICO7 Dares: ',
        modalTitle: 'Favorites'
    }
};

const localDares = [
    { en: "Bark like a dog for 10 seconds.", difficulty: "Easy", category: "Silly" },
    { en: "Text your best friend 'I know your secret' and don't reply for an hour.", difficulty: "Hard", category: "Social" },
    { en: "Do 15 pushups right now.", difficulty: "Medium", category: "Physical" }
];

const templates = {
    actions: ["Call", "Text", "Walk up to", "Yell at"],
    targets: ["your ex", "the first person you see", "your mom", "a random number"],
    phrases: ["'I still love you'", "'Do you have any cheese?'", "'I know what you did last summer'"]
};

function generateFromTemplate() {
    const action = templates.actions[Math.floor(Math.random() * templates.actions.length)];
    const target = templates.targets[Math.floor(Math.random() * templates.targets.length)];
    const phrase = templates.phrases[Math.floor(Math.random() * templates.phrases.length)];
    return { en: `${action} ${target} and say ${phrase}.`, difficulty: "Medium", category: "Social" };
}

async function getNewDare() {
    let dareObj = null;
    
    try {
        const res = await fetch('https://api.truthordarebot.xyz/api/dare');
        if (!res.ok) throw new Error("API failed");
        const data = await res.json();
        dareObj = { en: data.question, difficulty: data.rating || "Medium", category: "Random" };
    } catch (e) {
        if (Math.random() > 0.5) dareObj = generateFromTemplate();
        else dareObj = localDares[Math.floor(Math.random() * localDares.length)];
    }

    if (seenDares.includes(dareObj.en)) return getNewDare();
    
    seenDares.push(dareObj.en);
    if(seenDares.length > 50) seenDares.shift(); 
    localStorage.setItem('seenDares', JSON.stringify(seenDares));

    try {
        const transRes = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(dareObj.en)}&langpair=en|ar`);
        const transData = await transRes.json();
        dareObj.ar = transData.responseData.translatedText;
    } catch (e) {
        dareObj.ar = "حدث خطأ في الترجمة.";
    }

    return dareObj;
}

let currentDare = null;
let isAnimating = false;

function applyUIStrings() {
    const t = uiTranslations[currentLang];
    document.getElementById('siteTitle').innerHTML = t.title;
    document.getElementById('btnMainText').innerText = t.btnMain;
    document.getElementById('btnSubText').innerText = t.btnSub;
    document.getElementById('swipeHint').innerHTML = t.swipe;
    document.getElementById('modalTitle').innerText = t.modalTitle;
}

function getTranslatedMeta(dare) {
    if (currentLang === 'en') return { diff: dare.difficulty, cat: dare.category };
    const t = uiTranslations.ar;
    return {
        diff: t.diff[dare.difficulty] || dare.difficulty,
        cat: t.cat[dare.category] || dare.category
    };
}

function updateDareCardText() {
    if(!currentDare) return;
    const mainText = document.getElementById('mainText');
    const subText = document.getElementById('subText');
    const diffEl = document.getElementById('dareDifficulty');
    const catEl = document.getElementById('dareCategory');
    
    const meta = getTranslatedMeta(currentDare);
    diffEl.innerText = `🔥 ${meta.diff}`;
    catEl.innerText = meta.cat;

    if (currentLang === 'ar') {
        mainText.innerText = currentDare.ar;
        subText.innerText = currentDare.en;
        htmlRoot.setAttribute('dir', 'rtl');
    } else {
        mainText.innerText = currentDare.en;
        subText.innerText = currentDare.ar;
        htmlRoot.setAttribute('dir', 'ltr');
    }

    const favIcon = document.querySelector('#favBtn i');
    if(favorites.some(f => f.en === currentDare.en)) {
        favIcon.classList.replace('fa-regular', 'fa-solid');
    } else {
        favIcon.classList.replace('fa-solid', 'fa-regular');
    }
}

async function displayDare(direction = 'left') {
    if (isAnimating) return;
    isAnimating = true;

    const card = document.getElementById('dareCard');
    const btn = document.getElementById('generateBtn');
    
    btn.style.opacity = '0.5';
    btn.style.pointerEvents = 'none';
    
    const dare = await getNewDare();
    currentDare = dare;
    
    card.classList.add(`animate-swipe-${direction}`);
    
    setTimeout(() => {
        updateDareCardText();

        const opposite = direction === 'left' ? 'right' : 'left';
        
        card.style.transition = 'none';
        card.classList.remove(`animate-swipe-${direction}`);
        card.classList.add(`animate-swipe-${opposite}`);

        void card.offsetWidth;
        
        card.style.transition = '';
        card.classList.remove(`animate-swipe-${opposite}`);
        
        setTimeout(() => {
            isAnimating = false;
            btn.style.opacity = '1';
            btn.style.pointerEvents = 'auto';
        }, 400);
    }, 400);
}

document.getElementById('generateBtn').addEventListener('click', () => displayDare('left'));

document.getElementById('themeToggle').addEventListener('click', () => {
    isDarkTheme = !isDarkTheme;
    body.className = isDarkTheme ? 'dark' : 'light';
    localStorage.setItem('theme', isDarkTheme ? 'dark' : 'light');
    document.querySelector('#themeToggle i').className = isDarkTheme ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
});

document.getElementById('langToggle').addEventListener('click', () => {
    currentLang = currentLang === 'ar' ? 'en' : 'ar';
    localStorage.setItem('lang', currentLang);
    applyUIStrings();
    updateDareCardText();
});

document.getElementById('copyBtn').addEventListener('click', async () => {
    if(!currentDare) return;
    const t = uiTranslations[currentLang];
    const dareText = currentLang === 'ar' ? currentDare.ar : currentDare.en;
    await navigator.clipboard.writeText(`${t.copyPrefix}${dareText}`);
    
    const icon = document.querySelector('#copyBtn i');
    icon.className = 'fa-solid fa-check';
    setTimeout(() => {
        icon.className = 'fa-regular fa-copy';
    }, 1500);
});

document.getElementById('shareBtn').addEventListener('click', async () => {
    if(!currentDare) return;
    const shareText = currentLang === 'ar' ? currentDare.ar : currentDare.en;
    if (navigator.share) {
        navigator.share({
            title: currentLang === 'ar' ? 'تحديات نيكو' : '5NICO7 Dares',
            text: shareText,
            url: window.location.href
        });
    } else {
        alert('Web Share API not supported on this device.');
    }
});

document.getElementById('favBtn').addEventListener('click', () => {
    if(!currentDare) return;
    const favIcon = document.querySelector('#favBtn i');
    const index = favorites.findIndex(f => f.en === currentDare.en);
    
    if (index > -1) {
        favorites.splice(index, 1);
        favIcon.classList.replace('fa-solid', 'fa-regular');
    } else {
        favorites.push(currentDare);
        favIcon.classList.replace('fa-regular', 'fa-solid');
    }
    localStorage.setItem('favorites', JSON.stringify(favorites));
});

const favModal = document.getElementById('favModal');
document.getElementById('favBtnList').addEventListener('click', () => {
    renderFavorites();
    favModal.classList.add('active');
});
document.getElementById('closeModalBtn').addEventListener('click', () => {
    favModal.classList.remove('active');
});
favModal.addEventListener('click', (e) => {
    if(e.target === favModal) favModal.classList.remove('active');
});

function renderFavorites() {
    const list = document.getElementById('favoritesList');
    list.innerHTML = '';
    
    if(favorites.length === 0) {
        list.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding: 2rem;">${currentLang === 'ar' ? 'لا يوجد تحديات مفضلة بعد.' : 'No favorites yet.'}</p>`;
        return;
    }

    favorites.forEach((fav, index) => {
        const item = document.createElement('div');
        item.className = 'fav-item';
        item.innerHTML = `
            <div class="fav-text-container" dir="${currentLang === 'ar' ? 'rtl' : 'ltr'}">
                <span class="fav-ar">${currentLang === 'ar' ? fav.ar : fav.en}</span>
                <span class="fav-en">${currentLang === 'ar' ? fav.en : fav.ar}</span>
            </div>
            <button class="remove-fav-btn" onclick="removeFavorite(${index})"><i class="fa-solid fa-trash"></i></button>
        `;
        list.appendChild(item);
    });
}

window.removeFavorite = function(index) {
    const removedItem = favorites.splice(index, 1)[0];
    localStorage.setItem('favorites', JSON.stringify(favorites));
    renderFavorites();
    
    if(currentDare && currentDare.en === removedItem.en) {
        document.querySelector('#favBtn i').classList.replace('fa-solid', 'fa-regular');
    }
}

let isDragging = false;
let startX = 0;
const cardWrapper = document.getElementById('cardWrapper');

cardWrapper.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return; 
    
    isDragging = true;
    startX = e.clientX;
    cardWrapper.setPointerCapture(e.pointerId); 
});

cardWrapper.addEventListener('pointerup', e => {
    if (!isDragging) return;
    isDragging = false;
    const endX = e.clientX;
    const threshold = 50;
    
    if (endX < startX - threshold) displayDare('left');
    if (endX > startX + threshold) displayDare('right');
});

cardWrapper.addEventListener('pointercancel', () => {
    isDragging = false;
});

body.className = isDarkTheme ? 'dark' : 'light';
document.querySelector('#themeToggle i').className = isDarkTheme ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
applyUIStrings();

(async function init() {
    isAnimating = true;
    const card = document.getElementById('dareCard');
    
    card.style.transition = 'none';
    card.classList.add('animate-swipe-right'); 
    
    const dare = await getNewDare();
    currentDare = dare;
    updateDareCardText();
    
    void card.offsetWidth; 
    card.style.transition = '';
    card.classList.remove('animate-swipe-right'); 
    
    setTimeout(() => { isAnimating = false; }, 400);
})();
