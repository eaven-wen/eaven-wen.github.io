(() => {
  // Text is kept together by experience so that both languages describe the
  // same institution, role and dates.
  const projects = [
    {
      id: 'partners-summit',
      category: 'experience',
      year: '2026',
      title: { en: 'International Conference Volunteer', zh: '国际会议志愿服务' },
      subtitle: { en: 'CIEP 2026 · Beihang University Partners Summit', zh: '中国国际人才交流大会 · 2026北航全球合作伙伴峰会' },
      institution: { en: 'Beihang University', zh: '北京航空航天大学' },
      role: { en: 'Student volunteer', zh: '学生志愿者' },
      period: { en: '10–16 November 2026 · Shanghai & Hangzhou', zh: '2026 年 11 月 10—16 日 · 上海、杭州' },
      listType: { en: 'Volunteering · 2026', zh: '志愿服务 · 2026' },
      photo: {
        src: 'assets/partners-summit-2026.png', width: 1672, height: 941,
        caption: { en: 'University Partners Summit 2026', zh: '2026北航全球合作伙伴峰会' }
      },
      highlights: [
        {
          label: { en: 'International guest liaison', zh: '国际嘉宾接待' },
          detail: {
            en: 'Coordinated the Shanghai arrival of a visiting University of Michigan professor. Confirmed the onward rail itinerary in English and arranged the transfer from Pudong Airport to Hongqiao Railway Station with the driver.',
            zh: '负责密歇根大学来访教授抵沪后的交通衔接，以英语确认抵达及转乘安排，对接司机完成浦东机场至虹桥火车站的接送，衔接后续赴杭行程。'
          }
        },
        {
          label: { en: 'Site visits and group transport', zh: '参访与车辆调度' },
          detail: {
            en: 'Accompanied a full-day site visit in Shanghai and supported two visiting groups in Hangzhou, with 35 registered guests across the two groups. Coordinated meeting points, boarding and hotel transfers with group leaders, drivers and conference staff.',
            zh: '在上海随车保障全天参访，在杭州参与两个参访组的接驳服务（名单共 35 人）。对接会务、带队人员与司机，核对集合地点、乘车安排及酒店接驳。'
          }
        }
      ],
      sources: [{
        url: 'https://ev.buaa.edu.cn/info/1022/3350.htm',
        label: { en: 'Beihang University event report ↗', zh: '北航峰会报道 ↗' }
      }]
    },
    {
      id: 'henghexin',
      category: 'experience',
      year: '2026',
      title: { en: 'Legal internship at Henghexin', zh: '四川恒和信律师事务所法律实习' },
      institution: { en: 'Sichuan Henghexin Law Firm', zh: '四川恒和信律师事务所' },
      role: { en: 'Legal intern', zh: '法律实习生' },
      period: { en: '5 July – 24 August 2026', zh: '2026 年 7 月 5 日至 8 月 24 日' },
      listType: { en: 'Internship · 2026', zh: '实习 · 2026' },
      photo: {
        src: 'assets/henghexin-forum-2026.png', width: 1941, height: 810,
        caption: { en: 'Henghexin Law Firm · Half-year Work Conference and Development Forum, 2026', zh: '四川恒和信律师事务所2026年半年工作会议暨第十七届发展论坛' }
      },
      highlights: [
        {
          label: { en: 'Cross-border compliance and employment research', zh: '涉外合规与劳动用工检索' },
          detail: {
            en: 'Researched legislation, regulations and judicial decisions on cross-border compliance and employment matters for a partner’s team. Prepared issue-specific memoranda setting out applicable provisions, relevant judicial reasoning and legal risks for case preparation.',
            zh: '围绕合伙人团队办理的涉外合规与劳动用工事项，检索法规、规章及裁判案例。按具体法律问题撰写检索备忘录，列明适用条款、相关裁判依据与风险点，供律师准备案件。'
          }
        },
        {
          label: { en: 'Legal translation and terminology', zh: '法律翻译与术语整理' },
          detail: {
            en: 'Translated English-language legal materials and prepared bilingual reference notes. Compiled recurring terms and their Chinese equivalents into a glossary for the team to consult during translation and review.',
            zh: '翻译英文法律材料，编写双语参考笔记，将不同文件中反复出现的法律术语及对应译法整理为中英对照表，供团队翻译与审阅时查用。'
          }
        }
      ],
      sources: [{
        url: 'assets/henghexin-internship-en.pdf?v=portrait',
        preview: 'assets/henghexin-internship-en.jpg',
        width: 813, height: 1150,
        label: { en: 'Internship certificate in English (PDF) ↗', zh: '英文实习证明（PDF）↗' }
      }]
    },
    {
      id: 'zds',
      category: 'learning',
      year: '2025',
      title: {
        en: 'Interdisciplinary Summer School on Contemporary Germany',
        zh: '当代德国研究跨学科暑期学校'
      },
      subtitle: {
        en: 'From the Individual to the Nation: Society, State and Law in Transition',
        zh: '从个体到民族：变迁中的社会、国家与法'
      },
      institution: {
        en: 'Peking University · Humboldt University · Freie Universität Berlin · DAAD (funder)',
        zh: '北京大学德国研究中心 · 柏林洪堡大学 · 柏林自由大学 · 德国学术交流中心（资助）'
      },
      role: { en: 'Summer school participant', zh: '暑期学校学员' },
      period: { en: '14–25 July 2025', zh: '2025 年 7 月 14–25 日' },
      listType: { en: 'Summer school · 2025', zh: '暑期学校 · 2025' },
      photo: {
        src: 'assets/zds-partners-cutout.png', width: 2172, height: 724,
        caption: { en: 'ZDS Online Summer School — participating institutions', zh: 'ZDS 线上暑期学校相关机构' }
      },
      highlights: [
        {
          label: { en: 'German studies seminars', zh: '德国研究专题研讨' },
          detail: {
            en: 'Selected as one of 29 participants nationwide for a summer school organised by Peking University’s German Studies Center and two Berlin universities. Discussed German society through seminars and workshops taught in German on the rule of law, economic integration and cultural identity.',
            zh: '入选由北京大学德国研究中心与柏林两所高校联合举办的暑期学校，为全国遴选的 29 名学员之一。在中德学者主讲的全德语研讨课与工作坊中，从国家与法治、经济融入和文化认同三个角度讨论德国社会。'
          }
        },
        {
          label: { en: 'Historical evidence and national identity', zh: '民族认同与历史材料分析' },
          detail: {
            en: 'Constructed a chronology of the Berlin Wall for a seminar on national identity. Used the sequence of events to structure German-language discussion notes and ground contributions in the historical record.',
            zh: '围绕民族认同专题整理柏林墙历史时间线，以关键事件为线索撰写德语发言提纲，将历史资料用于课堂讨论。'
          }
        }
      ],
      sources: [{
        url: 'assets/zds-certificate-2025.pdf',
        preview: 'assets/zds-certificate-2025.jpg',
        label: { en: 'Certificate of completion (PDF) ↗', zh: '结业证书（PDF）↗' }
      }]
    },
    {
      id: 'ruc',
      category: 'learning',
      year: '2025',
      title: { en: 'International Commercial Transactions Law Workshop', zh: '国际商事交易法研习班' },
      institution: { en: 'Renmin University of China School of Law', zh: '中国人民大学法学院' },
      role: { en: 'Workshop participant', zh: '研习班学员' },
      period: { en: 'April and October 2025', zh: '2025 年 4 月、10 月' },
      listType: { en: 'Workshop · 2025', zh: '研习班 · 2025' },
      photo: {
        src: 'assets/ruc-law-school-cropped.png', width: 2167, height: 440,
        caption: { en: 'Renmin University of China Law School', zh: '中国人民大学法学院' }
      },
      highlights: [
        {
          label: { en: 'Cross-border transaction structures', zh: '跨境商事交易结构' },
          detail: {
            en: 'Attended two English-language workshop sessions taught by Rainer Kulms. Traced international sales from contracting and shipment to settlement, distinguishing the roles of agency and distribution agreements, letters of credit and syndicated lending.',
            zh: '分两期参加赖纳·库尔姆斯教授主讲的全英文研习班，沿国际货物买卖从签约、运输到结算的过程，梳理代理与分销安排、信用证支付和银团贷款在交易中承担的不同职能。'
          }
        },
        {
          label: { en: 'Jurisdiction and contractual risk', zh: '管辖选择与合同风险' },
          detail: {
            en: 'Developed course notes on how the choice of forum affects the cost of bringing a claim. Examined how anticipated litigation costs and potential damages can inform the parties’ choices when drafting a contract.',
            zh: '以争议解决条款为切入点，整理管辖地、诉讼费用与潜在赔偿责任之间的关系，分析交易双方如何在订约阶段考虑日后发生争议的成本。'
          }
        }
      ],
      sources: []
    },
    {
      id: 'outreach',
      photo: {
        src: 'assets/yuxing-shaohua-poster.webp', width: 1980, height: 1162,
        caption: { en: 'Beihang University · Yuxing Shaohua outreach team poster', zh: '北京航空航天大学 · 语行韶华实践队海报' }
      },
      category: 'experience',
      year: '2025',
      title: { en: 'University Admissions Outreach and Students’ College Choices', zh: '高校招生信息触达与学生择校决策分析' },
      subtitle: { en: 'Beihang University · Field research at 11 secondary schools across nine provinces', zh: '北航「语行韶华」实践队 · 九省十一所中学招生调研' },
      institution: { en: 'Beihang University', zh: '北京航空航天大学' },
      role: { en: 'Research team lead', zh: '调研组组长' },
      period: { en: 'January–April 2025', zh: '2025 年 1–4 月' },
      listType: { en: 'Research · 2025', zh: '调研 · 2025' },
      highlights: [
        {
          label: { en: 'Multi-province fieldwork', zh: '跨地区调研与宣讲' },
          detail: {
            en: 'Led a 14-member team conducting admissions outreach and research at 11 secondary schools across nine provinces. The team delivered 13 talks and collected 235 valid questionnaires. Led the Chongqing Foreign Language School visit, addressing questions about humanities programmes and recommendation-based admission at the information stand and in a school radio interview.',
            zh: '统筹 14 人团队在九省十一所中学开展招生宣讲与调研，协调问卷发放、回访及资料汇总。团队完成 13 场主题宣讲，回收 235 份有效问卷。负责重庆外国语学校专场，结合展位咨询和母校广播站采访回应北航文科培养与保送政策问题。'
          }
        },
        {
          label: { en: 'Applicant priorities and information gaps', zh: '择校需求与信息渠道' },
          detail: {
            en: 'Compared survey responses with follow-up feedback to distinguish what students wanted to know from how they found information. Among respondents, 89% prioritised graduate employment outcomes, 83% wanted clarity on changing majors and 70% found admissions information channels unclear.',
            zh: '对照问卷选项与回访反馈，区分学生关心的内容和获取信息时遇到的困难。受访者中，89% 关注就业质量，83% 关注转专业机制，70% 表示招生信息获取渠道不够清晰。'
          }
        },
        {
          label: { en: 'Research report and recommendations', zh: '调研报告与招生建议' },
          detail: {
            en: 'Led the writing of the team’s 16,000-character Chinese report. Recommended collecting questions before each visit, addressing degree pathways and major-transfer policies during talks, and keeping an online channel open afterwards. Presented the findings and recommendations with teammates at the final defence.',
            zh: '牵头撰写约 1.6 万字的团队报告，建议宣讲前征集高频问题，集中解读专业培养与转专业政策，并保留会后线上答疑渠道。与队友在结项答辩中汇报调研依据与建议。'
          }
        }
      ],
      sources: []
    },
    {
      id: 'ieso',
      photo: {
        src: 'assets/ieso-beijing-2024.jpg', width: 850, height: 378,
        caption: { en: 'Group photograph at the 17th International Earth Science Olympiad, Beijing, 2024.', zh: '第十七届国际地球科学奥林匹克竞赛现场合影，2024 年，北京。' }
      },
      category: 'experience',
      year: '2024',
      title: { en: '17th International Earth Science Olympiad Global Finals', zh: '第十七届国际地球科学奥林匹克竞赛全球总决赛' },
      institution: { en: 'Peking University and co-hosts · Beijing', zh: '北京大学等联合主办 · 北京' },
      role: { en: 'Volunteer liaison', zh: '赛事志愿者' },
      period: { en: 'August 2024', zh: '2024 年 8 月' },
      listType: { en: 'Volunteering · 2024', zh: '志愿服务 · 2024' },
      highlights: [
        {
          label: { en: 'Delegation liaison', zh: '国际代表团联络' },
          detail: {
            en: 'Supported delegation liaison at the International Earth Science Olympiad, which brought together 136 students and 110 delegation leaders and teachers from 35 countries and regions. Checked arrangements for individual competitions, team projects and field activities with delegations and organisers.',
            zh: '在来自 35 个国家和地区的 136 名学生、110 名带队教师参加的国际地球科学奥林匹克竞赛中，协助代表团与组委会核对个人竞赛、团队项目及实地活动的日程。'
          }
        },
        {
          label: { en: 'Multilingual event support', zh: '多语种现场协调' },
          detail: {
            en: 'Communicated schedules and on-site arrangements in Mandarin, English and German. Collected questions from students and teachers, verified the details with the relevant event staff and relayed the answers to delegations.',
            zh: '使用中、英、德三种语言传达赛程与现场安排，归集参赛师生提出的问题，向相应会务人员核实，再将处理安排反馈给代表团。'
          }
        }
      ],
      sources: [{ url: 'https://newsen.pku.edu.cn/news_events/news/global/14397.html', label: { en: 'Peking University event report ↗', zh: '北京大学赛事报道 ↗' } }]
    },
    {
      id: 'munich',
      category: 'learning',
      year: '2025',
      title: { en: 'Intensive German Course and Intercultural Presentation', zh: '德语强化与跨文化项目研究' },
      subtitle: { en: 'Ludwig-Maximilians-Universität München · 6 ECTS credits', zh: '慕尼黑大学 · 6 个欧洲学分' },
      institution: { en: 'Ludwig-Maximilians-Universität München', zh: '慕尼黑大学' },
      role: { en: 'Course participant', zh: '课程学员' },
      period: { en: '5–29 August 2025', zh: '2025 年 8 月 5–29 日' },
      listType: { en: 'Study · 2025', zh: '学习 · 2025' },
      photo: {
        src: 'assets/munich-lmu.png', width: 1920, height: 1000,
        caption: { en: 'Ludwig-Maximilians-Universität München', zh: '慕尼黑大学' }
      },
      highlights: [
        {
          label: { en: 'Intensive German programme', zh: '德语强化研修' },
          detail: {
            en: 'Completed 90 class hours of intensive German in Munich with support from Beihang’s overseas study programme, earning six ECTS credits. Collaborated with international classmates on the final project, presenting and defending the group’s comparative findings in German.',
            zh: '在北航“远航计划”支持下赴慕尼黑完成 90 课时德语强化课程，获得 6 个欧洲学分。与国际学员合作完成结业研究，以德语开展小组讨论、汇报比较结果并参加现场答辩。'
          }
        },
        {
          label: { en: 'Comparative food culture', zh: '饮食文化比较' },
          detail: {
            en: 'Compared sources on eating and consumption habits across cultures and synthesised the findings for one part of the group project. Used Sichuan hot pot to explain two aspects of the same meal to an international audience in German, describing both the numbing sensation of Sichuan pepper and the custom of sharing a pot at the table.',
            zh: '围绕不同文化中的饮食与消费习惯检索资料，独立归纳小组项目中所负责的比较内容。以四川火锅为例，在展示稿中分别处理花椒“麻感”的德语表达与围桌共食的习俗，向不同文化背景的听众解释同一种饮食体验。'
          }
        }
      ],
      sources: []
    },
    {
      id: 'beihang',
      category: 'learning',
      title: { en: 'Beihang University', zh: '北京航空航天大学' },
      subtitle: { en: 'B.A. in German Language and Literature', zh: '德语语言文学学士' },
      institution: { en: 'School of Foreign Languages · Beijing, China', zh: '外国语学院 · 中国北京' },
      role: { en: 'Undergraduate student', zh: '本科生' },
      period: { en: '2024–2028 (expected)', zh: '2024–2028（预计毕业）' },
      listType: { en: 'German Language and Literature · 2024–2028 (expected)', zh: '德语语言文学 · 2024–2028（预计毕业）' },
      photo: {
        src: 'assets/beihang-logo-blue.png', width: 1983, height: 793,
        caption: { en: 'Beihang University', zh: '北京航空航天大学' }
      },
      highlights: [
        {
          label: { en: 'German language and literature', zh: '德语语言文学' },
          detail: {
            en: 'Studied German language, linguistics, intercultural communication and European culture and society, alongside coursework in computing and artificial intelligence. Earned a 3.71/4.00 GPA, an Excellent grade in the national German major examination (Level 4) and 553 in the College English Test (Band 6).',
            zh: '主修综合德语、语言学、跨文化传播及欧洲文化与社会，修读计算机基础与人工智能导论。平均学分绩点 3.71/4.00，德语专业四级优秀，大学英语六级 553 分。'
          }
        },
        {
          label: { en: 'Campus card discount partnerships', zh: '校园卡优惠合作' },
          detail: {
            en: 'Helped negotiate campus card offers with three merchants for the Student Union’s Public Relations Department. Compared student discounts with public group-buying prices and reviewed restrictions on when and how offers could be used. Built a spreadsheet to record agreed terms and track enquiries, bookings and redemptions.',
            zh: '在校学生会公共关系部参与三家商户的校园卡优惠磋商，对照公开团购价评估学生折扣，核对适用时段与优惠叠加条件。建立合作台账，记录约定条款，并设置咨询、预约和核销跟踪指标。'
          }
        },
        {
          label: { en: 'Campus roles', zh: '校内职务' },
          detail: {
            en: 'Served as class study representative, a member of the Student Union’s Public Relations Department and a member of the University Art Troupe’s hosting team.',
            zh: '担任班级学习委员，参与校学生会公共关系部及校艺术团主持团工作。'
          }
        }
      ],
      sources: []
    }
  ];

  const labels = {
    institution: { en: 'Institution', zh: '机构' },
    role: { en: 'Role', zh: '身份' },
    period: { en: 'Period', zh: '时间' },
    back: { en: '← All experiences', zh: '← 所有经历' },
    next: { en: 'Next experience', zh: '下一段经历' }
  };

  function localized(tag, className, copy) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.dataset.copyEn = copy.en;
    element.dataset.copyZh = copy.zh;
    element.textContent = copy.en;
    return element;
  }

  function smallArtwork(src) {
    return src?.replace(/^assets\/(partners-summit-2026|henghexin-forum-2026|zds-partners-cutout|ruc-law-school-cropped|beihang-logo-blue)\.png$/, 'assets/web/$1.webp');
  }

  function linkToProject(project, className) {
    const link = document.createElement('a');
    link.className = className;
    link.href = '#work/' + project.id;
    link.dataset.route = 'work';
    link.dataset.entry = project.id;
    const preview = project.photo?.src || project.sources?.find(source => source.preview)?.preview;
    if (preview) link.dataset.preview = smallArtwork(preview);
    const previewColors = {
      'partners-summit': '#d7e8f2', henghexin: '#f0d4b8', munich: '#d5e6d8',
      zds: '#e8eef4', ruc: '#e7cfcc', outreach: '#d7e8ed', ieso: '#d8e2eb'
    };
    if (previewColors[project.id]) link.dataset.previewColor = previewColors[project.id];
    if (project.id === 'beihang') link.dataset.previewColor = '#06178c';
    if (['zds', 'ruc'].includes(project.id)) link.dataset.previewFull = 'true';
    return link;
  }

  const list = document.querySelector('#work-list');
  const home = document.querySelector('#home-entries');
  const studies = document.querySelector('#case-studies');

  const displayOrder = ['partners-summit', 'henghexin', 'munich', 'zds', 'ruc', 'outreach', 'ieso', 'beihang'];
  projects.sort((a, b) => displayOrder.indexOf(a.id) - displayOrder.indexOf(b.id));

  const nextTitles = {
    'partners-summit': { en: 'University Partners Summit', zh: '北航全球合作伙伴峰会' },
    henghexin: { en: 'Henghexin Law Firm', zh: '恒和信律师事务所' },
    munich: { en: 'Intensive German at Ludwig-Maximilians-Universität München', zh: '慕尼黑大学德语强化研修' },
    ruc: { en: 'International Transactions Law', zh: '国际商事交易法研习班' },
    outreach: { en: 'Admissions Outreach and College Choices', zh: '招生信息触达与择校决策' },
    ieso: { en: 'Earth Science Olympiad', zh: '国际地球科学奥林匹克竞赛' },
    beihang: { en: 'Beihang University', zh: '北京航空航天大学' }
  };

  projects.forEach((project, index) => {
    const row = document.createElement('article');
    row.dataset.category = project.category;
    const link = linkToProject(project, 'project-link');
    if (project.photo) {
      const artwork = document.createElement('img');
      artwork.className = 'project-artwork';
      // Reserve the artwork's space before lazy loading sizes the equal-height rows.
      const thumbnail = smallArtwork(project.photo.src);
      artwork.width = thumbnail === project.photo.src ? project.photo.width : 1100;
      artwork.height = Math.round(artwork.width * project.photo.height / project.photo.width);
      artwork.src = thumbnail;
      artwork.alt = '';
      artwork.loading = 'lazy';
      artwork.decoding = 'async';
      link.style.setProperty('--project-tone', link.dataset.previewColor || '#f3f3f3');
      link.append(artwork);
    }
    link.append(
      localized('strong', 'project-title', project.title),
      localized('span', 'project-institution', project.institution),
      localized('span', 'project-type', project.listType)
    );
    row.append(link);
    list.append(row);

    if (['henghexin', 'zds', 'outreach'].includes(project.id)) {
      const homeLink = linkToProject(project, '');
      homeLink.append(localized('span', '', project.title));
      const year = document.createElement('small');
      year.textContent = project.year + ' ↗';
      homeLink.append(year);
      home.append(homeLink);
    }

    const study = document.createElement('article');
    study.id = 'case-' + project.id;
    study.className = 'case-study';
    study.hidden = true;

    const back = document.createElement('a');
    back.className = 'case-back';
    back.href = '#work';
    back.dataset.route = 'work';
    back.append(localized('span', '', labels.back));
    study.append(back, localized('h1', 'case-title', project.caseTitle || project.title));

    if (project.subtitle) study.append(localized('p', 'case-subtitle', project.subtitle));

    const facts = document.createElement('dl');
    facts.className = 'case-facts';
    ['institution', 'role', 'period'].forEach(key => {
      const fact = document.createElement('div');
      fact.append(localized('dt', '', labels[key]), localized('dd', '', project[key]));
      facts.append(fact);
    });
    study.append(facts);

    if (project.photo) {
      const figure = document.createElement('figure');
      figure.className = 'case-photo';
      const image = document.createElement('img');
      const small = smallArtwork(project.photo.src);
      if (small !== project.photo.src) {
        image.sizes = '(max-width:700px) 82vw, 740px';
        image.srcset = small + ' 1100w, ' + project.photo.src + ' ' + project.photo.width + 'w';
      }
      image.src = project.photo.src;
      image.alt = '';
      image.width = project.photo.width;
      image.height = project.photo.height;
      image.loading = 'lazy';
      figure.append(image, localized('figcaption', '', project.photo.caption));
      study.append(figure);
    }

    const highlights = document.createElement('ul');
    highlights.className = 'case-highlights';
    for (const { label, detail } of project.highlights) {
      const item = document.createElement('li');
      item.append(localized('strong', '', { en: label.en + ': ', zh: label.zh + '：' }), localized('span', '', detail));
      highlights.append(item);
    }
    study.append(highlights);

    if (project.sources.length) {
      const sources = document.createElement('div');
      sources.className = 'case-sources';
      project.sources.forEach(source => {
        const sourceLink = document.createElement('a');
        sourceLink.href = source.url;
        sourceLink.target = '_blank';
        sourceLink.rel = 'noopener noreferrer';
        if (source.preview) {
          sourceLink.className = 'case-certificate';
          const image = document.createElement('img');
          image.src = source.preview;
          image.alt = '';
          image.width = source.width || 1078;
          image.height = source.height || 779;
          image.loading = 'lazy';
          sourceLink.append(image);
        }
        sourceLink.append(localized('span', '', source.label));
        sources.append(sourceLink);
      });
      study.append(sources);
    }

    const footer = document.createElement('div');
    footer.className = 'case-footer';
    const next = projects[(index + 1) % projects.length];
    const nextLink = linkToProject(next, 'case-next');
    nextLink.append(localized('span', 'next-label', labels.next),
      localized('span', 'next-title', nextTitles[next.id] || next.title));
    if (nextLink.dataset.preview) {
      const mask = document.createElement('span');
      mask.className = 'next-window';
      const image = document.createElement('img');
      image.src = nextLink.dataset.preview;
      image.alt = '';
      image.loading = 'lazy';
      image.style.backgroundColor = nextLink.dataset.previewColor;
      mask.append(image);
      nextLink.append(mask);
    }
    const all = document.createElement('a');
    all.className = 'case-all contact-pill';
    all.href = '#work';
    all.dataset.route = 'work';
    const count = document.createElement('sup');
    count.textContent = projects.length;
    const ink = document.createElement('i');
    ink.className = 'contact-ink';
    ink.setAttribute('aria-hidden', 'true');
    all.append(ink, localized('span', '', { en: 'All work', zh: '全部经历' }), count);
    const buttonZone = document.createElement('div');
    buttonZone.className = 'case-all-zone';
    buttonZone.append(all);
    footer.append(nextLink, buttonZone);
    study.append(footer);
    studies.append(study);
  });

  document.querySelectorAll('.filter[data-filter]').forEach(button => {
    const ink = document.createElement('i');
    ink.className = 'contact-ink';
    ink.setAttribute('aria-hidden', 'true');
    button.prepend(ink);
    const category = button.dataset.filter;
    if (category === 'all') return;
    const count = projects.filter(project => project.category === category).length;
    const number = document.createElement('sup');
    number.className = 'filter-count';
    number.textContent = count;
    button.append(number);
  });

  // Keep Chinese names and phrases intact without changing the copy or page titles.
  const phrases = [
    ['四川恒和信律师事务所', '法律实习'],
    ['当代德国研究', '跨学科暑期学校'],
    ['高校招生信息触达', '与学生择校决策分析'],
    ['第十七届', '国际地球科学', '奥林匹克竞赛', '全球总决赛'],
    ['德语强化', '与跨文化项目研究'],
    ['国际商事交易法', '研习班'],
    ['国际会议', '志愿服务'],
    ['北京航空航天大学'],
    ['中国国际人才交流大会', ' · ', '2026北航', '全球合作伙伴峰会'],
    ['2026 年 11 月 10—16 日', ' · 上海、杭州']
  ];
  const zhBreaks = new Map(phrases.map(parts => [parts.join(''), parts]));
  document.addEventListener('site-language-change', event => {
    const key = event.detail.language === 'zh' ? 'copyZh' : 'copyEn';
    document.querySelectorAll('[data-copy-en]').forEach(element => {
      const text = element.dataset[key];
      const parts = key === 'copyZh' && zhBreaks.get(text);
      if (!parts) {
        element.textContent = text;
        return;
      }
      element.replaceChildren(...parts.map(part => {
        const span = document.createElement('bdi');
        span.className = 'zh-unit';
        span.textContent = part;
        return span;
      }));
    });
  });

})();
