const chinese = {
  'Work': '经历', 'About': '关于', 'About Eaven': '关于 Eaven', 'Contact': '联系', 'Home': '首页', 'NAVIGATION': '导航', 'LANGUAGE': '语言', 'Menu': '菜单',
  'Located in': '现居', 'Beijing': '北京', 'German Studies': '德语专业', 'Beihang University': '北京航空航天大学',
  'Yutong Wen studies German at Beihang University. Her experiences span research, international volunteering and learning across disciplines.': '文与同就读于北京航空航天大学德语专业。她的大学经历涉及社会实践、国际志愿服务与跨学科学习。',
  'German studies, international experiences, and the stories along the way.': '在语言学习与不同的经历中，记录一路上的探索。',
  'About me': '关于我', 'SELECTED EXPERIENCES': '部分经历', 'School outreach & research': '返校宣讲与择校调研',
  'International volunteering': '国际志愿服务', 'Learning across borders': '跨地域学习', 'More experiences ↗': '更多经历 ↗',
  'Selected work': '经历', 'and experiences': '与学习', 'All': '全部', 'Learning': '学习', 'Experience': '实践',
  'NAME': '名称', 'LOCATION': '地点', 'INSTITUTION': '机构', 'TYPE': '类别', 'Research · 2025': '调研 · 2025',
  'As part of the Yuxing Shaohua team, Yutong helped coordinate a survey about students’ university choices, contributing to questionnaire design, analysis and the team presentation.': '在语行韶华实践队，文与同参与协调关于高中生择校的调研，参与问卷设计、分析与团队答辩。',
  'The team gathered 235 valid questionnaires alongside school visits and follow-up conversations.': '团队收集了 235 份有效问卷，并开展返校宣讲与后续回访。',
  'International Earth Science Olympiad': '国际地球科学奥林匹克竞赛', 'Volunteer · 2024': '志愿服务 · 2024',
  'Yutong volunteered at the international event, supporting communication and coordination with participants from different countries and regions.': '文与同作为赛事志愿者，参与国际选手联络与现场沟通协调。',
  'German language summer school': '德语暑期学校', 'Munich': '慕尼黑', 'Online': '线上', 'Learning · 2025': '学习 · 2025',
  'An intensive German-language course and an opportunity to learn alongside an international group in Munich.': '在慕尼黑参加德语强化课程，与来自不同国家的同学共同学习。',
  'A German-language summer programme organised by Peking University’s Centre for German Studies with partners in Berlin.': '参加由北京大学德国研究中心与柏林合作伙伴共同举办的德语暑期课程。',
  'International commercial transactions': '国际商事交易法研习班', 'Renmin University': '中国人民大学', 'Course · 2025': '课程 · 2025',
  'An English-taught programme at Renmin University exploring international commercial transactions, including jurisdiction and dispute resolution.': '参加中国人民大学英文授课研习班，学习国际商事交易中的管辖权与争议解决等议题。',
  'Yutong Wen': '文与同', '© Yutong Wen': '© 文与同', '2026 © Edition': '2026 © 版本', 'Yutong (Eaven) Wen studies German at Beihang University. Her university experience has taken her from the classroom to research, international volunteering and study programmes in Germany.': '文与同（Eaven）就读于北京航空航天大学德语专业。大学期间，她从课堂出发，参与社会调研与国际志愿服务，也曾赴德国参加学习项目。',
  'Alongside her studies, she has served as a class representative for academic affairs and wellbeing, and trained with the university hosting group.': '她担任班级学习委员与心理委员，也参加校艺术团主持团的学习与训练。',
  'Outside university, she enjoys travel, photography and discovering new places.': '课余时间，她喜欢旅行、摄影和探索新的地方。',
  'Let’s start a': '让我们', 'conversation': '聊聊', 'What’s your name?': '怎么称呼你？', 'What’s your email?': '你的邮箱是？', 'What would you like to talk about?': '你想聊些什么？', 'Opens your email app with a draft.': '将打开邮件应用，并生成一封草稿。', 'Send it!': '发送！', 'CONTACT DETAILS': '联系方式', 'Xueyuan Road Campus': '学院路校区', '37 Xueyuan Road': '学院路37号', 'Haidian District, Beijing 100191': '北京市海淀区 100191', 'Beyond the classroom': '课堂之外', 'Always exploring...': '一直在探索……', 'Phone': '电话', 'Let’s connect': '保持联系', 'Get in touch': '联系我', 'Email': '邮箱', 'VERSION': '版本', 'LOCAL TIME': '当地时间', 'Back to top ↑': '回到顶部 ↑'
};
const translatable = [];
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  if (node.parentElement.closest('script, .loader, .transition, .language, #clock, .intro-large, .marquee, [data-copy-en]')) continue;
  const original = node.nodeValue;
  if (Object.hasOwn(chinese, original.trim())) translatable.push({ node, original, key: original.trim() });
}
let language = 'en';
const introCopy = document.querySelector('.intro-large');
const introEnglish = introCopy.textContent;
const imageDescriptions = {
  'Yutong by the lake': '文与同在湖边', 'Yutong with a cat outdoors': '文与同与一只猫在户外',
  'TWY signature': 'TWY 签名',
  "Yutong Wen's handwritten signature": '文与同的手写签名'
};
const translatableImages = Array.from(document.querySelectorAll('img[alt]'))
  .filter(image => Object.hasOwn(imageDescriptions, image.alt))
  .map(image => ({ image, original: image.alt }));
document.querySelectorAll('.language').forEach(button => button.addEventListener('click', () => {
  const reading = rememberPosition();
  language = language === 'en' ? 'zh' : 'en';
  document.documentElement.lang = language;
  translatable.forEach(({node, original, key}) => { node.nodeValue = language === 'zh' ? original.replace(key, chinese[key]) : original; });
  introCopy.textContent = language === 'zh' ? chinese[introEnglish.trim()] : introEnglish;
  introCopy.removeAttribute('aria-label');
  document.querySelectorAll('.language').forEach(item => {
    item.textContent = language === 'en' ? '中文' : 'EN';
    item.setAttribute('aria-label', language === 'en' ? '切换为中文' : 'Switch to English');
  });
  document.querySelector('.menu-button').setAttribute('aria-label', language === 'zh' ? (menuOpen ? '关闭菜单' : '打开菜单') : (menuOpen ? 'Close menu' : 'Open menu'));
  document.querySelector('[data-view="list"]').setAttribute('aria-label', language === 'zh' ? '列表视图' : 'List view');
  document.querySelector('[data-view="grid"]').setAttribute('aria-label', language === 'zh' ? '网格视图' : 'Grid view');
  document.querySelectorAll('.location-mark, .about-orb').forEach(button => button.setAttribute('aria-label', language === 'zh' ? '查看签名' : 'View signature'));
  document.querySelector('#signature-dialog').setAttribute('aria-label', language === 'zh' ? '文与同的签名' : "Yutong Wen's signature");
  document.querySelector('.signature-close').setAttribute('aria-label', language === 'zh' ? '关闭签名' : 'Close signature');
  translatableImages.forEach(({ image, original }) => {
    image.alt = language === 'zh' ? imageDescriptions[original] : original;
  });
  document.dispatchEvent(new CustomEvent('site-language-change', { detail: { language } }));
  updateTitle();
  clock();
  window.siteMotion?.languageChanged();
  if (reading.y > 0) restorePosition(reading);
  history.replaceState({ ...history.state, language }, '');
}));
if (history.state?.language === 'zh') document.querySelector('.site-nav .language').click();
