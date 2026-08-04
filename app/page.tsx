"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, Dispatch, SetStateAction } from "react";
import { calculateScore } from "./lib/scoring";

type Project = {
  id: string;
  name: string;
  client: string;
  owner: string;
  amount: number;
  stage: string;
  expectedClose: string;
};

type Report = {
  id: string;
  projectId: string;
  weekStart: string;
  reporter: string;
  cScores: number[];
  cEvidence?: string[];
  fScores: number[];
  fEvidence?: string[];
  wScore: number;
  wEvidence?: string;
  evidenceConfidence: number;
  coachName?: string;
  coachRole?: string;
  probability: number;
  momentum: number;
  zone: string;
  progressLabel: string;
  progressNote: string;
  blocker: string;
  nextAction: string;
  createdAt: string;
};

const C_ITEMS = [
  ["C1", "我方推进路径", "本项目内部流程、关键节点与资源分工是否清楚？"],
  ["C2", "客户采购流程", "采购阶段、时间表、招投标及审批节点是否清楚？"],
  ["C3", "客户组织结构", "主要成员、汇报关系与个人共鸣点是否清楚？"],
  ["C4", "决策结构", "决策人、影响力、角色定位与当前倾向是否清楚？"],
  ["C5", "立项与决策标准", "立项原因、每位关键人的决策点与TOP3标准是否清楚？"],
  ["C6", "资金与付款", "预算来源、到位情况、付款习惯与信用是否清楚？"],
  ["C7", "各方可用资源", "我方、伙伴和竞对可调动的资源及作用是否清楚？"],
  ["C8", "竞争动作与SWOT", "各方动作、优劣势及客户眼中的评价是否清楚？"],
  ["C9", "关键成功因素", "项目KSF及最重要三个因素的变化是否清楚？"],
];

const F_ITEMS = [
  ["F1", "价值匹配领先", "最高决策者和关键人认为我方价值匹配度最高"],
  ["F2", "关键人主动协助", "关键人主动提供信息、策划或推动项目"],
  ["F3", "多数人倾向我方", "决策机构中的多数成员已经倾向或选定我方"],
];

const FALLBACK_PROJECTS: Project[] = [
  { id: "p-metro", name: "智慧轨道综合平台", client: "华东轨道集团", owner: "陈悦", amount: 12800000, stage: "方案评审", expectedClose: "2026-10-30" },
  { id: "p-factory", name: "智能工厂升级项目", client: "远峰制造", owner: "周明", amount: 6800000, stage: "商务谈判", expectedClose: "2026-09-18" },
  { id: "p-energy", name: "园区能源管理系统", client: "临港产业园", owner: "林岚", amount: 4200000, stage: "需求确认", expectedClose: "2026-11-15" },
];

const FALLBACK_REPORTS: Report[] = [
  { id: "demo-1", projectId: "p-factory", weekStart: "2026-08-03", reporter: "周明", cScores: [2,2,2,2,2,1,1,2,1], fScores: [2,2,1], wScore: 2, evidenceConfidence: 4, probability: 84, momentum: 7, zone: "赢单区", progressLabel: "稳步推进", progressNote: "客户完成技术澄清，采购邀请我方准备合同条款。", blocker: "付款节点仍需法务确认。", nextAction: "周四前完成合同偏离表并约见财务负责人。", createdAt: "2026-08-04" },
  { id: "demo-2", projectId: "p-metro", weekStart: "2026-08-03", reporter: "陈悦", cScores: [2,2,2,1,2,2,1,1,1], fScores: [2,1,1], wScore: 1, evidenceConfidence: 3, probability: 66, momentum: 2, zone: "观察区", progressLabel: "基本持平", progressNote: "完成第二轮方案汇报，技术团队认可度提升。", blocker: "尚未接触最终拍板人，竞对正在推动标书参数。", nextAction: "通过业务副总安排高层价值沟通，确认评标TOP3。", createdAt: "2026-08-04" },
  { id: "demo-3", projectId: "p-energy", weekStart: "2026-08-03", reporter: "林岚", cScores: [2,1,1,0,1,0,0,1,0], fScores: [1,0,0], wScore: 0, evidenceConfidence: 2, probability: 39, momentum: -6, zone: "风险区", progressLabel: "轻微倒退", progressNote: "客户预算审批延后，原联系人无法确认新时间。", blocker: "资金来源与决策链均未确认。", nextAction: "在本周完成采购流程和资金状态的双源验证。", createdAt: "2026-08-04" },
];

function mondayOfCurrentWeek() {
  const now = new Date();
  const day = now.getDay() || 7;
  now.setDate(now.getDate() - day + 1);
  return now.toISOString().slice(0, 10);
}

function money(value: number) {
  return new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function StatusControl({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div className="status-control" role="group" aria-label="确认状态">
      {[[0, "未知"], [1, "部分"], [2, "确认"]].map(([score, label]) => (
        <button key={score} type="button" className={value === score ? "active" : ""} onClick={() => onChange(Number(score))}>{label}</button>
      ))}
    </div>
  );
}

export default function Home() {
  const [view, setView] = useState<"dashboard" | "update" | "history">("dashboard");
  const [projects, setProjects] = useState<Project[]>(FALLBACK_PROJECTS);
  const [reports, setReports] = useState<Report[]>(FALLBACK_REPORTS);
  const [projectId, setProjectId] = useState(FALLBACK_PROJECTS[0].id);
  const [weekStart, setWeekStart] = useState(mondayOfCurrentWeek());
  const [reporter, setReporter] = useState("");
  const [cScores, setCScores] = useState(Array(9).fill(0));
  const [cEvidence, setCEvidence] = useState(Array(9).fill(""));
  const [fScores, setFScores] = useState(Array(3).fill(0));
  const [fEvidence, setFEvidence] = useState(Array(3).fill(""));
  const [wScore, setWScore] = useState(0);
  const [wEvidence, setWEvidence] = useState("");
  const [confidence, setConfidence] = useState(3);
  const [coachName, setCoachName] = useState("");
  const [coachRole, setCoachRole] = useState("");
  const [progressNote, setProgressNote] = useState("");
  const [blocker, setBlocker] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [newProject, setNewProject] = useState({ name: "", client: "", owner: "", amount: "", stage: "需求确认", expectedClose: "" });

  useEffect(() => {
    fetch("/api/dashboard")
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => {
        if (data.projects?.length) {
          setProjects(data.projects);
          setProjectId(data.projects[0].id);
        }
        if (Array.isArray(data.reports)) setReports(data.reports);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const existing = reports.find(
      (report) => report.projectId === projectId && report.weekStart === weekStart,
    );
    if (existing) {
      setReporter(existing.reporter);
      setCScores(existing.cScores);
      setCEvidence(existing.cEvidence ?? Array(9).fill(""));
      setFScores(existing.fScores);
      setFEvidence(existing.fEvidence ?? Array(3).fill(""));
      setWScore(existing.wScore);
      setWEvidence(existing.wEvidence ?? "");
      setConfidence(existing.evidenceConfidence);
      setCoachName(existing.coachName ?? "");
      setCoachRole(existing.coachRole ?? "");
      setProgressNote(existing.progressNote);
      setBlocker(existing.blocker);
      setNextAction(existing.nextAction);
      return;
    }
    setReporter(projects.find((project) => project.id === projectId)?.owner ?? "");
    setCScores(Array(9).fill(0));
    setCEvidence(Array(9).fill(""));
    setFScores(Array(3).fill(0));
    setFEvidence(Array(3).fill(""));
    setWScore(0);
    setWEvidence("");
    setConfidence(3);
    setCoachName("");
    setCoachRole("");
    setProgressNote("");
    setBlocker("");
    setNextAction("");
  }, [projectId, weekStart, reports, projects]);

  const preview = useMemo(() => calculateScore({ cScores, fScores, wScore, evidenceConfidence: confidence }), [cScores, fScores, wScore, confidence]);
  const latestByProject = useMemo(() => projects.map((project) => ({ project, report: reports.filter((report) => report.projectId === project.id).sort((a, b) => b.weekStart.localeCompare(a.weekStart))[0] })), [projects, reports]);
  const totalPipeline = projects.reduce((sum, project) => sum + project.amount, 0);
  const weightedPipeline = latestByProject.reduce((sum, item) => sum + item.project.amount * ((item.report?.probability ?? 20) / 100), 0);

  function updateAt(setter: Dispatch<SetStateAction<number[]>>, index: number, value: number) {
    setter((current) => current.map((item, itemIndex) => itemIndex === index ? value : item));
  }

  function updateTextAt(setter: Dispatch<SetStateAction<string[]>>, index: number, value: string) {
    setter((current) => current.map((item, itemIndex) => itemIndex === index ? value : item));
  }

  async function submitReport() {
    if (!reporter.trim()) { setNotice("请先填写本周填报人"); return; }
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, weekStart, reporter, cScores, cEvidence, fScores, fEvidence, wScore, wEvidence, evidenceConfidence: confidence, coachName, coachRole, progressNote, blocker, nextAction }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "保存失败");
      const refreshed = await fetch("/api/dashboard").then((result) => result.json());
      if (Array.isArray(refreshed.reports)) setReports(refreshed.reports);
      setNotice(data.updated ? "本周反馈已更新，分析结果已重新计算。" : "本周反馈已提交，分析结果已生成。");
      setView("dashboard");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "保存失败，请稍后重试");
    } finally { setSaving(false); }
  }

  async function createProject() {
    if (!newProject.name || !newProject.client || !newProject.owner || !newProject.expectedClose) {
      setNotice("请完整填写项目名称、客户、负责人和预计签约日");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newProject, amount: Number(newProject.amount || 0) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "新增项目失败");
      setProjects((current) => [...current, data.project]);
      setProjectId(data.project.id);
      setReporter(data.project.owner);
      setNewProject({ name: "", client: "", owner: "", amount: "", stage: "需求确认", expectedClose: "" });
      setShowProjectForm(false);
      setNotice("项目已创建，可以开始填写本周反馈。");
      setView("update");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "新增项目失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main>
      <header className="topbar">
        <div className="brand"><span className="brand-mark">C</span><div><strong>C139 Pulse</strong><small>项目赢单周报</small></div></div>
        <nav aria-label="主要导航">
          <button className={view === "dashboard" ? "active" : ""} onClick={() => setView("dashboard")}>项目总览</button>
          <button className={view === "update" ? "active" : ""} onClick={() => setView("update")}>填写周报</button>
          <button className={view === "history" ? "active" : ""} onClick={() => setView("history")}>历史记录</button>
        </nav>
        <div className="top-actions"><button className="secondary compact" onClick={() => setShowProjectForm(true)}>新增项目</button><button className="primary compact" onClick={() => setView("update")}>＋ 本周反馈</button></div>
      </header>
      {notice && <div className="toast" role="status">{notice}<button aria-label="关闭提示" onClick={() => setNotice("")}>×</button></div>}
      {showProjectForm && <div className="modal-backdrop" role="presentation"><section className="project-modal" role="dialog" aria-modal="true" aria-labelledby="new-project-title"><button className="modal-close" aria-label="关闭" onClick={() => setShowProjectForm(false)}>×</button><p className="eyebrow">NEW OPPORTUNITY</p><h2 id="new-project-title">新增项目商机</h2><p>建立项目后，即可按周记录 C139 状态与进展。</p><div className="modal-fields"><label>项目名称<input value={newProject.name} onChange={(event) => setNewProject({ ...newProject, name: event.target.value })} placeholder="如：智能工厂升级项目" /></label><label>客户名称<input value={newProject.client} onChange={(event) => setNewProject({ ...newProject, client: event.target.value })} placeholder="客户公司" /></label><label>销售负责人<input value={newProject.owner} onChange={(event) => setNewProject({ ...newProject, owner: event.target.value })} placeholder="姓名" /></label><label>预计金额（元）<input type="number" min="0" value={newProject.amount} onChange={(event) => setNewProject({ ...newProject, amount: event.target.value })} placeholder="0" /></label><label>当前阶段<select value={newProject.stage} onChange={(event) => setNewProject({ ...newProject, stage: event.target.value })}><option>需求确认</option><option>方案评审</option><option>招投标</option><option>商务谈判</option><option>合同审批</option></select></label><label>预计签约日<input type="date" value={newProject.expectedClose} onChange={(event) => setNewProject({ ...newProject, expectedClose: event.target.value })} /></label></div><button className="primary modal-submit" disabled={saving} onClick={createProject}>{saving ? "正在创建…" : "创建项目并填写周报"}</button></section></div>}

      {view === "dashboard" && (
        <section className="page dashboard-page">
          <div className="hero-row">
            <div><p className="eyebrow">WEEKLY COMMAND CENTER</p><h1>本周项目脉搏</h1><p>用可验证的客户信号，判断每个商机正在靠近还是远离赢单。</p></div>
            <div className="week-chip"><span>当前周</span><strong>{weekStart}</strong></div>
          </div>
          <div className="metric-grid">
            <article><span>活跃商机</span><strong>{projects.length}</strong><small>本周需更新 {Math.max(0, projects.length - reports.filter((r) => r.weekStart === weekStart).length)} 个</small></article>
            <article><span>Pipeline 总额</span><strong>¥{money(totalPipeline)}</strong><small>覆盖 {new Set(projects.map((p) => p.owner)).size} 位负责人</small></article>
            <article><span>加权商机额</span><strong>¥{money(weightedPipeline)}</strong><small>基于最新模型估算</small></article>
            <article className="accent-card"><span>赢单区项目</span><strong>{latestByProject.filter((item) => item.report?.zone === "赢单区").length}</strong><small>仍需持续验证 1W 与关键证据</small></article>
          </div>
          <div className="section-head"><div><h2>商机健康度</h2><p>按最新一周反馈排序，点击项目可直接更新。</p></div><div className="legend"><span className="dot green"/>赢单区 <span className="dot amber"/>观察区 <span className="dot red"/>风险区</div></div>
          <div className="project-table">
            <div className="table-row table-head"><span>项目 / 客户</span><span>负责人</span><span>阶段</span><span>C139</span><span>本周走势</span><span>估算概率</span><span></span></div>
            {[...latestByProject].sort((a, b) => (b.report?.probability ?? 0) - (a.report?.probability ?? 0)).map(({ project, report }) => (
              <div className="table-row" key={project.id}>
                <span className="project-name"><strong>{project.name}</strong><small>{project.client} · ¥{money(project.amount)}</small></span>
                <span>{project.owner}</span><span><em>{project.stage}</em></span>
                <span className="c139-code">{report ? `${report.wScore / 2}W · ${report.fScores.reduce((a,b) => a+b,0)/2}F · ${report.cScores.reduce((a,b) => a+b,0)/2}C` : "待首报"}</span>
                <span className={`trend ${(report?.momentum ?? 0) < 0 ? "down" : "up"}`}>{report ? `${report.momentum > 0 ? "↑" : report.momentum < 0 ? "↓" : "→"} ${report.progressLabel}` : "— 未更新"}</span>
                <span className="probability"><b>{report?.probability ?? 20}%</b><i><u style={{ width: `${report?.probability ?? 20}%` }}/></i></span>
                <button className="arrow" aria-label={`更新${project.name}`} onClick={() => { setProjectId(project.id); setReporter(project.owner); setView("update"); }}>→</button>
              </div>
            ))}
          </div>
          <aside className="model-note"><strong>关于概率</strong><span>当前数值是 C139 规则估算，不是统计承诺。积累真实赢单/输单结果后，应按贵司行业、金额与销售周期重新校准。</span></aside>
        </section>
      )}

      {view === "update" && (
        <section className="page update-page">
          <div className="update-heading"><div><p className="eyebrow">WEEKLY FIELD REPORT</p><h1>更新项目商机</h1><p>只确认有证据支持的状态。未知不是坏消息，错误的确定性才是。</p></div><div className={`zone-badge ${preview.zone}`}>{preview.zone}</div></div>
          <div className="update-layout">
            <div className="form-column">
              <article className="form-card basics"><div className="card-number">01</div><div className="card-title"><h2>本周信息</h2><p>确认项目、周次与填报人</p></div><div className="field-grid">
                <label>项目<select value={projectId} onChange={(event) => setProjectId(event.target.value)}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name} · {project.client}</option>)}</select></label>
                <label>周起始日（周一）<input type="date" value={weekStart} onChange={(event) => setWeekStart(event.target.value)} /></label>
                <label>填报人<input value={reporter} onChange={(event) => setReporter(event.target.value)} placeholder="姓名" /></label>
              </div></article>

              <article className="form-card"><div className="card-number">02</div><div className="card-title"><h2>9C · 必清事项</h2><p>未知 / 部分确认 / 已确认，对应 0 / 0.5 / 1C</p></div>
                <div className="item-list">{C_ITEMS.map(([code, title, help], index) => <div className="score-item" key={code}><div className="score-copy"><b>{code}</b><div><strong>{title}</strong><small>{help}</small></div></div><StatusControl value={cScores[index]} onChange={(value) => updateAt(setCScores, index, value)} /><input className="evidence-input" value={cEvidence[index]} onChange={(event) => updateTextAt(setCEvidence, index, event.target.value)} placeholder="证据或信息来源（建议填写）" /></div>)}</div>
              </article>

              <article className="form-card"><div className="card-number">03</div><div className="card-title"><h2>3F · 趋赢力标杆</h2><p>用客户的实际行为判断，而不是口头礼貌评价</p></div>
                <div className="item-list">{F_ITEMS.map(([code, title, help], index) => <div className="score-item" key={code}><div className="score-copy"><b>{code}</b><div><strong>{title}</strong><small>{help}</small></div></div><StatusControl value={fScores[index]} onChange={(value) => updateAt(setFScores, index, value)} /><input className="evidence-input" value={fEvidence[index]} onChange={(event) => updateTextAt(setFEvidence, index, event.target.value)} placeholder="客户行为证据" /></div>)}</div>
              </article>

              <article className="form-card"><div className="card-number">04</div><div className="card-title"><h2>1W · 决定力</h2><p>最高决策者是否明确支持并推动我方</p></div>
                <div className="win-row"><div><strong>最高决策者支持</strong><small>“见过高层”不等于支持；需记录明确选择或推进动作。</small></div><StatusControl value={wScore} onChange={setWScore} /></div>
                <label className="full-label">关键证据<textarea value={wEvidence} onChange={(event) => setWEvidence(event.target.value)} placeholder="例如：总经理要求采购在周五前与我方完成合同条款确认。" /></label>
              </article>

              <article className="form-card"><div className="card-number">05</div><div className="card-title"><h2>教练与证据质量</h2><p>校准主观判断，降低“销售乐观偏差”</p></div>
                <div className="field-grid"><label>教练 / 内线姓名<input value={coachName} onChange={(event) => setCoachName(event.target.value)} placeholder="可使用内部代号" /></label><label>角色与信息接近度<input value={coachRole} onChange={(event) => setCoachRole(event.target.value)} placeholder="如：项目发起人 / 决策层助理" /></label><label>本周证据可信度<select value={confidence} onChange={(event) => setConfidence(Number(event.target.value))}><option value={1}>1 · 单一推测</option><option value={2}>2 · 单一来源</option><option value={3}>3 · 有行为佐证</option><option value={4}>4 · 多源交叉确认</option><option value={5}>5 · 决策人直接确认</option></select></label></div>
              </article>

              <article className="form-card"><div className="card-number">06</div><div className="card-title"><h2>本周变化与下一步</h2><p>让评分落到下一项可执行动作</p></div>
                <label className="full-label">本周实际进展<textarea value={progressNote} onChange={(event) => setProgressNote(event.target.value)} placeholder="发生了什么新的客户行为或项目节点变化？" /></label>
                <div className="two-fields"><label>最大阻碍<textarea value={blocker} onChange={(event) => setBlocker(event.target.value)} placeholder="当前最可能导致输单的因素" /></label><label>下周关键动作<textarea value={nextAction} onChange={(event) => setNextAction(event.target.value)} placeholder="明确责任人、对象和截止时间" /></label></div>
              </article>
            </div>

            <aside className="analysis-panel">
              <p className="eyebrow">LIVE ANALYSIS</p><h2>实时诊断</h2><div className="score-ring" style={{ "--score": `${preview.probability * 3.6}deg` } as CSSProperties}><div><strong>{preview.probability}</strong><span>%</span><small>估算赢单率</small></div></div>
              <div className="score-summary"><div><span>情报完整度</span><b>{preview.cTotal.toFixed(1)} / 9C</b></div><div><span>趋赢标杆</span><b>{preview.fTotal.toFixed(1)} / 3F</b></div><div><span>决定力</span><b>{(wScore / 2).toFixed(1)} / 1W</b></div><div><span>证据可信度</span><b>{preview.confidence}</b></div></div>
              <div className="diagnosis"><strong>系统判断</strong><p>{preview.zone === "赢单区" ? "关键赢单条件已形成，但仍需验证合同、预算和竞争变化。" : preview.zone === "风险区" ? "当前缺少决定性支持或基础情报，请优先补齐最大缺口。" : "项目存在积极信号，但尚未形成稳定赢单结构。"}</p></div>
              <div className="priority"><span>本周优先补齐</span><strong>{preview.cTotal < 6 ? "把必清事项推进到 6C" : wScore < 2 ? "取得最高决策者的明确支持" : preview.fTotal < 2 ? "发展关键人主动协助" : "锁定商务与交付风险"}</strong></div>
              <button className="primary submit" onClick={submitReport} disabled={saving}>{saving ? "正在分析…" : "提交并生成周报"}</button><small className="disclaimer">概率为规则模型估算，需以贵司历史输赢单数据持续校准。</small>
            </aside>
          </div>
        </section>
      )}

      {view === "history" && (
        <section className="page history-page"><div className="hero-row"><div><p className="eyebrow">EVIDENCE LOG</p><h1>历史周报</h1><p>保留每周判断依据，复盘概率为什么变化。</p></div></div><div className="history-list">{[...reports].sort((a,b) => b.weekStart.localeCompare(a.weekStart)).map((report) => { const project = projects.find((item) => item.id === report.projectId); return <article key={report.id}><div className="history-date"><strong>{report.weekStart.slice(5)}</strong><span>{report.weekStart.slice(0,4)}</span></div><div className="history-main"><div><h2>{project?.name ?? "项目"}</h2><p>{report.progressNote || "本周未填写文字进展"}</p></div><div className="history-tags"><em>{report.zone}</em><span className={report.momentum < 0 ? "negative" : "positive"}>{report.momentum > 0 ? "+" : ""}{report.momentum} pts</span></div><div className="history-details"><span><small>填报人</small>{report.reporter}</span><span><small>最大阻碍</small>{report.blocker || "未填写"}</span><span><small>下一步</small>{report.nextAction || "未填写"}</span></div></div><div className="history-score"><strong>{report.probability}%</strong><small>{report.progressLabel}</small></div></article>; })}</div></section>
      )}
      <footer><span>C139 Pulse · 用事实更新判断</span><span>模型版本 v1.0 · 规则透明 · 支持历史校准</span></footer>
    </main>
  );
}
