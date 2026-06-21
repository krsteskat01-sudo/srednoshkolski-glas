// Едноставен преведувачки слој.
// Клучот е МАКЕДОНСКИОТ изворен текст; за МК се враќа клучот, за EN/SQ преводот.
// Сѐ што не е преведено паѓа назад на македонски (главниот јазик).

export const DEFAULT_LANG = 'mk'

export const LANGUAGES = [
  { code: 'mk', label: 'Македонски', flag: '🇲🇰' },
  { code: 'en', label: 'English',    flag: '🇬🇧' },
  { code: 'sq', label: 'Shqip',      flag: '🇦🇱' },
]

// EN / SQ преводи по македонски изворен текст
const en = {
  // Navbar
  'Пребарај дискусии...': 'Search discussions...',
  'Форуми': 'Forums',
  'Настани': 'Events',
  'Последни': 'Recent',
  'Пребарај': 'Search',
  'Најава': 'Log in',
  'Регистрација': 'Sign up',
  'Промени тема': 'Toggle theme',
  'Мојот профил': 'My profile',
  'Модерација': 'Moderation',
  'Управувај форуми': 'Manage forums',
  'Одјави се': 'Log out',

  // Sidebar
  'Почетна': 'Home',
  'Последни коментари': 'Recent comments',
  'Пребарај теми': 'Search topics',
  '+ Нова дискусија': '+ New discussion',
  'Теми на форумот': 'Forum topics',
  'Сите објави': 'All posts',
  'По училиште': 'By school',
  '+ Нов форум': '+ New forum',
  'уште форуми': 'more forums',
  'Прикажи помалку': 'Show less',
  'Се вчитува...': 'Loading...',
  'Нема форуми уште': 'No forums yet',
  'Нема училишта уште': 'No schools yet',
  'Форуми и категории': 'Forums & categories',
  'Зачувај': 'Save',
  'Откажи': 'Cancel',
  'Пристапност и јазик': 'Accessibility & language',
  'Форуми и категории': 'Forums & categories',

  // Preferences
  'Преференци': 'Preferences',
  'Пристапност': 'Accessibility',
  'Јазик': 'Language',
  'Дислексичен режим': 'Dyslexia-friendly mode',
  'Полесно читање за дислексија': 'Easier reading for dyslexia',
  'Тема': 'Theme',
  'Светла': 'Light',
  'Темна': 'Dark',
  'Вклучено': 'On',
  'Исклучено': 'Off',

  // Auth pages
  'Придружи се на заедницата': 'Join the community',
  'Добредојде назад': 'Welcome back',
  'Најави се за да продолжиш': 'Sign in to continue',
  'Приклучи се на заедницата на средношколци во Македонија — споделувај, прашувај, поврзувај се. Никогаш нема да објавиме ништо на твоите профили без твоја дозвола.':
    'Join the community of high-schoolers in Macedonia — share, ask, connect. We will never post anything on your profiles without your permission.',
  'Веќе имаш сметка?': 'Already have an account?',
  'Немаш сметка?': "Don't have an account?",
  'Најави се': 'Sign in',
  'Регистрирај се': 'Sign up',

  // Onboarding
  'Избери псевдоним': 'Choose a pseudonym',
  'Твоето училиште': 'Your school',
  'Избери го твојот був': 'Choose your owl',
  'Правила на заедницата': 'Community rules',
  'Продолжи →': 'Continue →',
  'Назад': 'Back',
  'Влези во заедницата ✓': 'Enter the community ✓',

  // Post / feed
  'Реагирај': 'React',
  'Ми се допаѓа': 'Like',
  'Супер': 'Love',
  'Хаха': 'Haha',
  'Воа': 'Wow',
  'Тажно': 'Sad',
  'Лути ме': 'Angry',
  'Коментари': 'Comments',
  'Зачувај': 'Save',
  'Зачувано!': 'Saved!',
  'Пријави': 'Report',
  'Започни нова дискусија': 'Start a new discussion',
  '+ Нова дискусија': '+ New discussion',
  'Дискусии': 'Discussions',
  'Во тренд': 'Trending',
  'Популарни': 'Popular',
  'Нови': 'New',
  'Истакнати': 'Featured',
  'Вчитај повеќе': 'Load more',
  'Нема објави. Биди прв!': 'No posts yet. Be the first!',
  'Се вчитуваат дискусии...': 'Loading discussions...',
  'Постот е избришан': 'Post deleted',
  'Види превод': 'See translation',
  'Види оригинал': 'See original',
  'Преведува...': 'Translating...',
  'Преводот не успеа': 'Translation failed',
  'Преведено': 'Translated',

  // Profile
  'Мојот профил': 'My profile',
  'Псевдоним': 'Pseudonym',
  'Аватар': 'Avatar',
  'Училиште': 'School',
  'Школска година (опционално)': 'School year (optional)',
  'Зачувај промени': 'Save changes',
  'Се зачувува...': 'Saving...',
  'Зачувано': 'Saved',
  'Мои дискусии': 'My discussions',
  'Зачувани': 'Saved',
}

const sq = {
  // Navbar
  'Пребарај дискусии...': 'Kërko diskutime...',
  'Форуми': 'Forume',
  'Настани': 'Ngjarje',
  'Последни': 'Të fundit',
  'Пребарај': 'Kërko',
  'Најава': 'Hyr',
  'Регистрација': 'Regjistrohu',
  'Промени тема': 'Ndrysho temën',
  'Мојот профил': 'Profili im',
  'Модерација': 'Moderim',
  'Управувај форуми': 'Menaxho forumet',
  'Одјави се': 'Dil',

  // Sidebar
  'Почетна': 'Ballina',
  'Последни коментари': 'Komentet e fundit',
  'Пребарај теми': 'Kërko tema',
  '+ Нова дискусија': '+ Diskutim i ri',
  'Теми на форумот': 'Temat e forumit',
  'Сите објави': 'Të gjitha postimet',
  'По училиште': 'Sipas shkollës',
  '+ Нов форум': '+ Forum i ri',
  'уште форуми': 'forume të tjera',
  'Прикажи помалку': 'Trego më pak',
  'Се вчитува...': 'Po ngarkohet...',
  'Нема форуми уште': 'Ende nuk ka forume',
  'Нема училишта уште': 'Ende nuk ka shkolla',
  'Форуми и категории': 'Forume & kategori',
  'Зачувај': 'Ruaj',
  'Откажи': 'Anulo',
  'Пристапност и јазик': 'Qasshmëria & gjuha',
  'Форуми и категории': 'Forume & kategori',

  // Preferences
  'Преференци': 'Preferencat',
  'Пристапност': 'Qasshmëria',
  'Јазик': 'Gjuha',
  'Дислексичен режим': 'Modaliteti për disleksi',
  'Полесно читање за дислексија': 'Lexim më i lehtë për disleksi',
  'Тема': 'Tema',
  'Светла': 'E çelët',
  'Темна': 'E errët',
  'Вклучено': 'Ndezur',
  'Исклучено': 'Fikur',

  // Auth pages
  'Придружи се на заедницата': 'Bashkohu me komunitetin',
  'Добредојде назад': 'Mirë se erdhe',
  'Најави се за да продолжиш': 'Hyr për të vazhduar',
  'Приклучи се на заедницата на средношколци во Македонија — споделувај, прашувај, поврзувај се. Никогаш нема да објавиме ништо на твоите профили без твоја дозвола.':
    'Bashkohu me komunitetin e nxënësve të shkollave të mesme në Maqedoni — ndaj, pyet, lidhu. Nuk do të postojmë kurrë asgjë në profilet tuaja pa lejen tuaj.',
  'Веќе имаш сметка?': 'Ke tashmë llogari?',
  'Немаш сметка?': 'Nuk ke llogari?',
  'Најави се': 'Hyr',
  'Регистрирај се': 'Regjistrohu',

  // Onboarding
  'Избери псевдоним': 'Zgjidh një pseudonim',
  'Твоето училиште': 'Shkolla jote',
  'Избери го твојот був': 'Zgjidh bufin tënd',
  'Правила на заедницата': 'Rregullat e komunitetit',
  'Продолжи →': 'Vazhdo →',
  'Назад': 'Mbrapa',
  'Влези во заедницата ✓': 'Hyr në komunitet ✓',

  // Post / feed
  'Реагирај': 'Reago',
  'Ми се допаѓа': 'Pëlqej',
  'Супер': 'Dua',
  'Хаха': 'Haha',
  'Воа': 'Uau',
  'Тажно': 'Trishtim',
  'Лути ме': 'Zemërim',
  'Коментари': 'Komente',
  'Зачувај': 'Ruaj',
  'Зачувано!': 'U ruajt!',
  'Пријави': 'Raporto',
  'Започни нова дискусија': 'Fillo një diskutim të ri',
  '+ Нова дискусија': '+ Diskutim i ri',
  'Дискусии': 'Diskutime',
  'Во тренд': 'Në trend',
  'Популарни': 'Popullore',
  'Нови': 'Të reja',
  'Истакнати': 'Të veçuara',
  'Вчитај повеќе': 'Ngarko më shumë',
  'Нема објави. Биди прв!': 'Ende nuk ka postime. Bëhu i pari!',
  'Се вчитуваат дискусии...': 'Po ngarkohen diskutimet...',
  'Постот е избришан': 'Postimi u fshi',
  'Види превод': 'Shih përkthimin',
  'Види оригинал': 'Shih origjinalin',
  'Преведува...': 'Po përkthehet...',
  'Преводот не успеа': 'Përkthimi dështoi',
  'Преведено': 'Përkthyer',

  // Profile
  'Мојот профил': 'Profili im',
  'Псевдоним': 'Pseudonimi',
  'Аватар': 'Avatari',
  'Училиште': 'Shkolla',
  'Школска година (опционално)': 'Viti shkollor (opsionale)',
  'Зачувај промени': 'Ruaj ndryshimet',
  'Се зачувува...': 'Po ruhet...',
  'Зачувано': 'U ruajt',
  'Мои дискусии': 'Diskutimet e mia',
  'Зачувани': 'Të ruajtura',
}

// За МК клучот е и преводот (proxy што враќа го самиот клуч).
const mk = new Proxy({}, { get: (_, key) => key })

export const translations = { mk, en, sq }
