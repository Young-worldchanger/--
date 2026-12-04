'use strict';

const root = document.querySelector('#app');
const identity = document.querySelector('#identity');
const storeKey = 'campus-community.v1';
const roles = ['展示答辩', '程序开发', '视觉设计', '数据分析'];
const projectTypes = ['竞赛', '课程作业'];
const types = [...projectTypes, '旅游出行', '运动健身', '学习自习', '休闲兴趣'];
const companionRole = '活动搭子';
const tags = ['竞赛交流', '课程作业', '经验分享', '校园讨论'];
const filters = { tag: '', type: '', role: '', interest: '', openOnly: false };
const me = () => identity.value;
const isAdmin = () => me() === '管理员';
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const date = (days = 0) => {
  const day = new Date();
  day.setDate(day.getDate() + days);
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
};
const timeLabel = time => new Date(time).toLocaleString('zh-CN', {
  month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
});
const read = key => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

const initialTime = Date.now();
const outingDemo = {
  id: 3, title: '周末去梅岭走一段', type: '旅游出行', role: companionRole,
  owner: '小竹', goal: '想找喜欢徒步或拍照的同学，在梅岭走一条轻松的路线，中途可以停下来拍照。',
  time: '周末上午，具体日期一起商量', place: '南昌梅岭', interests: ['徒步', '摄影'],
  slots: 2, apps: [], due: date(30)
};
const sampleTeams = [
  { id: 1, title: '校园无障碍路线地图', type: '竞赛', role: '展示答辩',
    owner: '小舟', goal: '整理校园无障碍通行路线，制作可交互地图。', time: '每周 3 小时', slots: 1 },
  { id: 2, title: '食堂客流观察手记', type: '课程作业', role: '数据分析',
    owner: '小竹', goal: '记录不同时段的排队情况，用图表解释午餐高峰。', time: '每周 2 小时', slots: 2 }
].map(team => ({ ...team, due: date(30), apps: [] }));

let data = read(storeKey) || {
  teams: read('zugedui.public.v1') || sampleTeams,
  topics: [
    { id: 1, title: '校园无障碍地图要先记录哪些点位？', tag: tags[0], author: '小舟',
      body: '想先记录教学楼入口、坡道、无障碍电梯和临时绕行路线。大家平时经过哪些容易被忽略的点位？',
      created: initialTime, updated: initialTime, replies: [
        { author: '小竹', body: '可以一起记录坡道入口和绕行方向，第一次走的人更容易找到路。', created: initialTime }
      ] },
    { id: 2, title: '小组作业刚开题，你们怎么分工？', tag: tags[1], author: '小竹',
      body: '我们小组准备观察食堂客流。除了记录时段和人数，大家觉得还有哪些变量值得一起记录？',
      created: initialTime - 60000, updated: initialTime - 60000, replies: [] }
  ],
  reports: []
};
if (!data.teams.some(item => item.id === outingDemo.id)) data.teams.push(outingDemo);

let notice = '';
const topic = id => data.topics.find(item => item.id === id && !item.hidden);
const team = id => data.teams.find(item => item.id === id);
const remaining = item => Math.max(0, item.slots - item.apps.filter(app => app.status === '已录取').length);
const open = item => remaining(item) > 0 && item.due >= date();
const teamStatus = item => !remaining(item) ? '已招满' : open(item) ? `剩余 ${remaining(item)} 个名额` : '报名已截止';
const route = () => {
  const [page, id] = (location.hash.slice(1) || 'home').split('/');
  return { page, id: Number(id) };
};
const save = message => {
  try {
    localStorage.setItem(storeKey, JSON.stringify(data));
    notice = message;
  } catch {
    notice = '当前浏览器无法保存记录，本次修改仅在当前页面有效。';
  }
};
function finish(message, target) {
  save(message);
  if (target) location.hash = target;
  render();
}
function options(items, selected, all) {
  const first = all ? `<option value="">${all}</option>` : '';
  return first + items.map(item => `<option${selected === item ? ' selected' : ''}>${escape(item)}</option>`).join('');
}
function action(label, target, primary = false) {
  return `<a class="button${primary ? ' primary' : ''}" href="#${target}">${label}</a>`;
}
function empty(message) {
  return `<p class="empty">${message}</p>`;
}
function interestBadges(item) {
  return (item.interests || []).map(value => `<span class="tag">${escape(value)}</span>`).join(' ');
}
function teamCard(item) {
  return `<article class="panel listing">
    <div class="listing-top">
      <span class="tag category">${escape(item.type)}</span>
      <span class="status${open(item) ? ' status-open' : ''}">${teamStatus(item)}</span>
    </div>
    <h2><a href="#team/${item.id}">${escape(item.title)}</a></h2>
    <p class="excerpt">${escape(item.goal)}</p>
    <div class="listing-meta meta">
      <span>${item.place ? `${escape(item.place)} · ` : ''}${escape(item.time)}</span>
      <span>${escape(item.role)} · 报名截止 ${escape(item.due)}</span>
    </div>
    ${item.interests?.length ? `<div class="interest-tags">${interestBadges(item)}</div>` : ''}
  </article>`;
}
function home() {
  return `<section class="home-intro">
    <h1>校园生活</h1>
  </section>
  <div class="home-links">
    <a class="home-link home-community" href="#community">
      <span class="home-art chat-art" aria-hidden="true">
        <span class="chat chat-back"></span>
        <span class="chat chat-front"></span>
      </span>
      <h2>社区讨论</h2>
      <span class="home-enter" aria-hidden="true">进入 <span>→</span></span>
    </a>
    <a class="home-link home-teams" href="#hall">
      <span class="home-art people-art" aria-hidden="true">
        <span class="person person-back"></span>
        <span class="person person-front"></span>
      </span>
      <h2>组个队</h2>
      <span class="home-enter" aria-hidden="true">进入 <span>→</span></span>
    </a>
  </div>`;
}

const avatarColors = { 小禾: 'green', 小舟: 'blue', 小竹: 'rose', 管理员: 'ink' };
function avatar(author) {
  const tone = Object.hasOwn(avatarColors, author) ? avatarColors[author] : 'green';
  return `<span class="feed-avatar avatar-${tone}" aria-hidden="true">${escape(author.slice(-1))}</span>`;
}
function communityPost(item) {
  const target = `#topic/${item.id}`;
  return `<article class="feed-post">
    ${avatar(item.author)}
    <div class="feed-content">
      <div class="feed-byline">
        <strong>${escape(item.author)}</strong>
        <time datetime="${new Date(item.updated).toISOString()}">${timeLabel(item.updated)}</time>
      </div>
      <h2><a href="${target}">${escape(item.title)}</a></h2>
      <p class="copy excerpt">${escape(item.body)}</p>
      <div class="feed-actions">
        <a class="feed-reply" href="${target}"><span class="reply-icon" aria-hidden="true"></span>${item.replies.length} 条回复</a>
        <span class="tag category">${escape(item.tag)}</span>
      </div>
    </div>
  </article>`;
}
function community() {
  const sorted = data.topics
    .filter(item => !item.hidden && (!filters.tag || item.tag === filters.tag))
    .sort((a, b) => b.updated - a.updated);
  return `<div class="community-layout">
    <section class="community-feed" aria-labelledby="community-heading">
      <div class="feed-heading row">
        <h1 id="community-heading">自由社区</h1>
        ${action('发布主题', 'new-topic', true)}
      </div>
      ${sorted.map(communityPost).join('') || empty('这个标签下暂时没有帖子。')}
    </section>
    <aside class="community-filter">
      <label>话题标签 <select data-filter="tag">${options(tags, filters.tag, '全部标签')}</select></label>
    </aside>
  </div>`;
}
function newTopic() {
  return `<a class="back" href="#community">返回社区讨论</a>
  <h1>发布主题</h1>
  <form class="panel" id="new-topic">
    <label>标题<input name="title" required maxlength="60"></label>
    <label>标签<select name="tag">${options(tags)}</select></label>
    <label>正文<textarea name="body" required maxlength="1600" rows="6"></textarea></label>
    <button class="primary">发布主题</button>
  </form>`;
}
function topicDetail(item) {
  const alreadyReported = data.reports.some(report => report.topicId === item.id && report.author === me());
  return `<a class="back" href="#community">返回社区讨论</a>
  <article class="panel topic-thread">
    <div class="thread-author">
      ${avatar(item.author)}
      <div class="feed-byline">
        <strong>${escape(item.author)}</strong>
        <time datetime="${new Date(item.created).toISOString()}">${timeLabel(item.created)}</time>
      </div>
    </div>
    <span class="tag category">${escape(item.tag)}</span>
    <h1>${escape(item.title)}</h1>
    <p class="copy">${escape(item.body)}</p>
    ${item.author === me() || isAdmin() ? '' : alreadyReported
      ? '<span class="meta">你已举报该主题</span>'
      : `<details><summary>举报主题</summary>
        <form id="report">
          <label>举报理由<textarea required name="body" maxlength="240"></textarea></label>
          <button>提交举报</button>
        </form></details>`}
  </article>
  <section class="thread-replies" aria-label="回复">
    <h2>回复（${item.replies.length}）</h2>
    ${item.replies.map(reply => `<article class="feed-post">
      ${avatar(reply.author)}
      <div class="feed-content">
        <div class="feed-byline"><strong>${escape(reply.author)}</strong>
          <time datetime="${new Date(reply.created).toISOString()}">${timeLabel(reply.created)}</time></div>
        <p class="copy">${escape(reply.body)}</p>
      </div>
    </article>`).join('') || empty('暂无回复。')}
    <form class="panel" id="reply">
      <label>回复内容<textarea name="body" required maxlength="800"></textarea></label>
      <button class="primary">发布回复</button>
    </form>
  </section>`;
}
function hall() {
  const interests = [...new Set(data.teams.flatMap(item => item.interests || []))];
  const list = data.teams.filter(item =>
    (!filters.type || item.type === filters.type) &&
    (!filters.role || item.role === filters.role && open(item)) &&
    (!filters.interest || item.interests?.includes(filters.interest)) &&
    (!filters.openOnly || open(item)));
  return `<section class="hero row"><h1>组个队</h1>${action('发布招募', 'recruit', true)}</section>
  <div class="panel filters">
    <label>招募类型 <select data-filter="type">${options(types, filters.type, '全部类型')}</select></label>
    <label>兴趣 <select data-filter="interest">${options(interests, filters.interest, '全部兴趣')}</select></label>
    <label>我的意向 <select data-filter="role">${options([...roles, companionRole], filters.role, '全部角色')}</select></label>
    <label class="check-filter"><input type="checkbox" data-filter="openOnly"${filters.openOnly ? ' checked' : ''}> 仅看招募中</label>
  </div>
  ${filters.role ? `<p class="meta">只显示仍在招募「${escape(filters.role)}」的队伍。</p>` : ''}
  ${list.length ? `<div class="listing-grid">${list.map(teamCard).join('')}</div>` : empty('暂无符合条件的队伍。')}`;
}
function recruit() {
  return `<a class="back" href="#hall">返回组队大厅</a>
  <h1>发布招募</h1>
  <form class="panel" id="recruit">
    <label>队伍名称<input required maxlength="60" name="title"></label>
    <label>活动计划或项目目标<textarea required maxlength="300" name="goal"></textarea></label>
    <div class="grid">
      <label>招募类型<select name="type">${options(types)}</select></label>
      <label data-project-role>招募角色<select name="role">${options(roles)}</select></label>
      <label>招募人数<input type="number" min="1" max="20" value="1" required name="slots"></label>
      <label>报名截止<input required type="date" name="due" min="${date()}" value="${date(7)}"></label>
    </div>
    <label>时间安排或每周投入<input required maxlength="60" placeholder="例如：周六上午，或每周 3 小时" name="time"></label>
    <label>活动区域（选填）<input maxlength="40" placeholder="例如：南昌梅岭" name="place"></label>
    <label>兴趣标签（选填）<input maxlength="80" placeholder="例如：徒步、摄影、美食" name="interests"></label>
    <button class="primary">发布队伍</button>
  </form>`;
}
function mine() {
  const list = data.teams.filter(item => item.owner === me() || item.apps.some(app => app.name === me()));
  return `<h1>我的队伍</h1>${list.length ? `<div class="listing-grid">${list.map(teamCard).join('')}</div>` : empty('你还没有发布招募或申请加入队伍。')}`;
}
function teamDetail(item) {
  const application = item.apps.find(app => app.name === me());
  let content = empty('招募已结束。');
  if (item.owner === me()) {
    content = `<h2>申请管理</h2>${item.apps.map((app, index) => `<article class="panel">
      <b>${escape(app.name)}</b>　<span class="meta">${escape(app.status)}</span>
      <p class="copy">${escape(app.note)}</p>
      ${app.status === '待审核' ? `<div class="actions">
        <button class="primary" data-review="accept" data-index="${index}">同意加入</button>
        <button data-review="decline" data-index="${index}">婉拒</button></div>` : ''}
      </article>`).join('') || empty('暂时没有收到申请。')}`;
  } else if (application) {
    content = `<article class="panel"><b>我的申请　${escape(application.status)}</b>
      <p class="copy">${escape(application.note)}</p></article>`;
  } else if (open(item)) {
    content = `<form class="panel" id="apply"><h2>申请加入 · ${escape(item.role)}</h2>
      <label>${item.role === companionRole ? '简单介绍你的兴趣和可参加时间' : '你能为队伍做什么？'}<textarea required maxlength="240" name="note"></textarea></label>
      <button class="primary">提交申请</button></form>`;
  }
  return `<a class="back" href="#hall">返回组队大厅</a>
  <article class="panel">
    <span class="tag">${escape(item.type)}</span><h1>${escape(item.title)}</h1>
    <p class="copy">${escape(item.goal)}</p>
    <p class="meta">发起人 ${escape(item.owner)}　${escape(item.time)}　报名截止 ${escape(item.due)}</p>
    ${item.place ? `<p class="meta">活动区域 ${escape(item.place)}</p>` : ''}
    ${interestBadges(item)}
    <p class="team-state"><b>${escape(item.role)}</b><span class="status${open(item) ? ' status-open' : ''}">${teamStatus(item)}</span></p>
  </article>${content}`;
}
function reports() {
  return `<h1>举报处理</h1>${data.reports.map(item => {
    const source = data.topics.find(entry => entry.id === item.topicId);
    return `<article class="panel">
      <h2>${escape(source.title)}</h2>
      <div class="meta">${escape(item.author)}　${escape(item.status)}</div>
      <p class="copy">${escape(item.body)}</p>
      ${source.hidden ? '<span class="meta">主题已隐藏</span>' : `<a href="#topic/${source.id}">查看主题</a>`}
      ${item.status === '待处理' ? `<div class="actions">
        <button data-moderate="hide" data-id="${item.id}">隐藏主题</button>
        <button data-moderate="dismiss" data-id="${item.id}">驳回举报</button></div>` : ''}
    </article>`;
  }).join('') || empty('暂时没有收到举报。')}`;
}
function render() {
  const { page, id } = route();
  const source = topic(id);
  const entry = team(id);
  const views = {
    home, community, 'new-topic': newTopic, hall, mine,
    topic: () => source && topicDetail(source),
    team: () => entry && teamDetail(entry),
    recruit: () => !id && recruit(),
    reports: () => isAdmin() && reports()
  };
  const view = Object.hasOwn(views, page) && views[page]();
  const section = ({ 'new-topic': 'community', topic: 'community', team: 'hall', recruit: 'hall' })[page] || page;
  const area = ['community', 'reports'].includes(section) ? 'community' : 'teams';
  for (const link of document.querySelectorAll('nav a')) {
    link.hidden = !view || link.dataset.area !== area || link.hash === '#reports' && !isAdmin();
    if (link.hash === `#${section}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.body.dataset.area = page === 'home' ? 'home' : area;
  root.innerHTML = (notice ? `<p class="notice" role="status">${escape(notice)}</p>` : '') +
    (view || `<h1>页面暂不可用</h1>${action('返回首页', 'home')}`);
}
function createRecruitment(fields) {
  const slots = Number(fields.slots);
  if (!Number.isInteger(slots) || slots < 1 || slots > 20 || fields.due < date()) return;
  if (!types.includes(fields.type)) return;
  const role = projectTypes.includes(fields.type) ? fields.role : companionRole;
  if (role !== companionRole && !roles.includes(role)) return;
  const interests = [...new Set(fields.interests.split(/[、,，；;]+/).map(value => value.trim()).filter(Boolean))].slice(0, 8);
  const entry = { ...fields, role, interests, slots, id: Date.now(), owner: me(), apps: [] };
  data.teams.unshift(entry);
  finish('招募已发布。', `team/${entry.id}`);
}
root.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const fields = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
  const optional = ['place', 'interests'];
  if (Object.entries(fields).some(([key, value]) => !optional.includes(key) && !value)) {
    alert('请填写完整内容。');
    return;
  }
  const { id } = route();
  const source = topic(id);
  const now = Date.now();
  switch (form.id) {
    case 'new-topic':
      if (!tags.includes(fields.tag)) return;
      filters.tag = '';
      data.topics.unshift({ ...fields, id: now, author: me(), created: now, updated: now, replies: [] });
      finish('主题已发布。', `topic/${now}`);
      break;
    case 'reply':
      if (!source) return;
      source.replies.push({ author: me(), body: fields.body, created: now });
      source.updated = now;
      finish('回复已发布。');
      break;
    case 'report':
      if (!source || source.author === me() || isAdmin()) return;
      if (data.reports.some(item => item.topicId === id && item.author === me())) return;
      data.reports.unshift({ id: now, topicId: id, author: me(), body: fields.body, status: '待处理' });
      finish('举报已提交，可切换管理员身份查看处理队列。');
      break;
    case 'recruit':
      createRecruitment(fields);
      break;
    case 'apply': {
      const entry = team(id);
      if (!entry || !open(entry) || entry.owner === me() || entry.apps.some(app => app.name === me())) return;
      entry.apps.push({ name: me(), note: fields.note, status: '待审核' });
      finish('申请已提交。');
      break;
    }
  }
});
root.addEventListener('click', event => {
  const review = event.target.closest('button[data-review]');
  const moderate = event.target.closest('button[data-moderate]');
  if (review) {
    const entry = team(route().id);
    const application = entry?.apps[Number(review.dataset.index)];
    const accept = review.dataset.review === 'accept';
    if (entry?.owner !== me() || application?.status !== '待审核' || accept && !remaining(entry)) return;
    application.status = accept ? '已录取' : '未录取';
    if (!remaining(entry)) {
      for (const app of entry.apps.filter(item => item.status === '待审核')) app.status = '名额已满';
    }
    finish(accept ? '已同意加入。' : '已婉拒申请。');
  }
  if (moderate && isAdmin()) {
    const report = data.reports.find(item => item.id === Number(moderate.dataset.id) && item.status === '待处理');
    if (!report) return;
    if (moderate.dataset.moderate === 'hide') {
      const source = topic(report.topicId);
      if (!source) return;
      source.hidden = true;
      for (const item of data.reports.filter(entry => entry.topicId === source.id && entry.status === '待处理')) {
        item.status = '已处理 · 主题隐藏';
      }
      finish('主题已从社区隐藏。');
    } else {
      report.status = '已驳回';
      finish('举报已驳回。');
    }
  }
});
root.addEventListener('change', event => {
  const input = event.target;
  if (input.name === 'type' && input.form?.id === 'recruit') {
    const roleField = input.form.querySelector('[data-project-role]');
    const project = projectTypes.includes(input.value);
    roleField.hidden = !project;
    roleField.querySelector('select').disabled = !project;
    return;
  }
  const filter = input.dataset.filter;
  if (!filter) return;
  filters[filter] = input.type === 'checkbox' ? input.checked : input.value;
  render();
  root.querySelector(`[data-filter="${filter}"]`)?.focus();
});
identity.addEventListener('change', () => {
  notice = '';
  render();
});
window.addEventListener('hashchange', () => {
  render();
  notice = '';
  window.scrollTo(0, 0);
});
window.addEventListener('storage', event => {
  if (event.key !== storeKey || !event.newValue) return;
  data = JSON.parse(event.newValue);
  render();
});
render();
