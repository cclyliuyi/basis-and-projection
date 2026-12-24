import React, { useState } from 'react';
import { Bot, Check, CheckCircle2, Code2, Copy, Download, MessageSquareMore, Stethoscope, Terminal, XCircle } from 'lucide-react';
import { AI_ERA_PACK, buildBasisMethodologySkillMarkdown } from '../data/aiEraPack';
import { CHAPTERS } from '../data/curriculum';
import { useStudyStore } from '../state/studyStore';

/** 每章失效破局后挂载的 AI 时代方法论实战三件套：给 AI 找茬门诊 + 15 行代码透视 + 苏格拉底伴读 Prompt */
export const AiEraChapterSuite: React.FC<{ chapterId: string }> = ({ chapterId }) => {
  const pack = AI_ERA_PACK[chapterId];
  const chapter = CHAPTERS.find((c) => c.id === chapterId);
  const { state, recordClinicChoice } = useStudyStore();

  const [tab, setTab] = useState<'clinic' | 'code' | 'socratic'>('clinic');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [studentQuestion, setStudentQuestion] = useState('');

  if (!pack) return null;

  const picked = state.clinicChoices[chapterId];
  const hasPicked = picked !== undefined;
  const isRight = picked === pack.clinic.answerIdx;

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
  };

  const socraticPrompt = [
    `我正在学习跨学科数字教材《基与投影》的 ${chapterId}《${chapter?.title ?? ''}》（核心聚焦：${pack.socraticFocus}）。`,
    studentQuestion.trim()
      ? `我目前卡住或想深究的问题是：「${studentQuestion.trim()}」`
      : '请先考我一个能检验我是否真正看懂本讲底层几何直觉的反直觉小问题。',
    '请你扮演苏格拉底式导师：不要一次性直接背诵长篇标准答案，而是用大白话生活比喻 + 《陌生系统五步解剖协议》（定空间度量 → 找对称群 → 查边界与谱 → 算自由度天花板 → 失配换基）一步步反问和引导我自己悟出结论！',
  ].join('\n');

  return (
    <section className="ai-suite-card" id={`${chapterId.toLowerCase()}-ai-clinic`} aria-label="AI 时代方法论实战工作台">
      <div className="ai-suite-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="ai-suite-badge">
            <Bot size={13} /> AI 时代方法论实战
          </span>
          <strong style={{ fontSize: 14.2, color: '#0f172a' }}>
            别和 AI 比手算积分——学会一眼揪出 AI 的选基 Bug，用方法论指挥它！
          </strong>
        </div>

        <div className="seg-group">
          <button
            type="button"
            className={`seg-btn ${tab === 'clinic' ? 'active' : ''}`}
            onClick={() => setTab('clinic')}
          >
            <Stethoscope size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
            ① 给 AI 找茬门诊 {hasPicked ? (isRight ? '✓' : '!') : ''}
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'code' ? 'active' : ''}`}
            onClick={() => setTab('code')}
          >
            <Code2 size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
            ② 15 行 Python 透视
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'socratic' ? 'active' : ''}`}
            onClick={() => setTab('socratic')}
          >
            <MessageSquareMore size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
            ③ 苏格拉底 AI 伴读
          </button>
        </div>
      </div>

      {tab === 'clinic' && (
        <div className="ai-suite-body">
          <div style={{ fontSize: 13.5, color: 'var(--text-primary)', lineHeight: 1.6 }}>
            <strong>真实工程案发现场：</strong>{pack.clinic.scenario}
          </div>
          <pre className="ai-code-block buggy">
            <code>{pack.clinic.aiBuggyCode}</code>
          </pre>
          <div style={{ fontSize: 12.8, fontWeight: 700, color: '#334155', marginTop: 2 }}>
            请用《五步解剖协议》当主治医生：上面这段 AI 代码到底栽在了哪一步？
          </div>
          <div className="predict-bet-options">
            {pack.clinic.options.map((opt, idx) => {
              let cls = 'predict-opt-btn';
              if (hasPicked) {
                if (idx === pack.clinic.answerIdx) cls += ' is-right';
                else if (idx === picked) cls += ' is-wrong';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  className={cls}
                  onClick={() => recordClinicChoice(chapterId, idx)}
                >
                  <span>{opt}</span>
                  {hasPicked && idx === pack.clinic.answerIdx && <CheckCircle2 size={16} color="#059669" style={{ flexShrink: 0 }} />}
                  {hasPicked && idx === picked && idx !== pack.clinic.answerIdx && <XCircle size={16} color="#dc2626" style={{ flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>

          {hasPicked && (
            <div className="ai-rx-box">
              <div style={{ fontSize: 13.2, lineHeight: 1.62 }}>
                <strong style={{ color: isRight ? '#065f46' : '#9a3412' }}>
                  {isRight ? '🩺 一针见血！主治医师诊断书：' : '🩺 会诊复盘（这就是学方法论的价值！）：'}
                </strong>{' '}
                {pack.clinic.diagnosis}
              </div>
              <div className="ai-prompt-prescription">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11.8, fontWeight: 700, color: '#0e7490' }}>
                    ✨ 内行工程师纠偏 Prompt 处方（下次直接这样指挥 AI，准确率 100%）：
                  </span>
                  <button
                    type="button"
                    className="lab-btn"
                    style={{ padding: '2px 9px', fontSize: 11.5 }}
                    onClick={() => copyText('rx', pack.clinic.expertPrompt)}
                  >
                    {copiedKey === 'rx' ? <><Check size={12} /> 已复制处方</> : <><Copy size={12} /> 复制纠偏 Prompt</>}
                  </button>
                </div>
                <div style={{ fontSize: 12.6, color: '#155e75', fontFamily: 'var(--font-sans)', lineHeight: 1.55 }}>
                  “{pack.clinic.expertPrompt}”
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'code' && (
        <div className="ai-suite-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 13.6, color: '#0f172a' }}>
              <Terminal size={14} style={{ verticalAlign: -2, marginRight: 5, color: '#0e7490' }} />
              {pack.codeXray.title}
            </strong>
            <button
              type="button"
              className="lab-btn"
              style={{ padding: '3px 10px', fontSize: 12 }}
              onClick={() => copyText('code', pack.codeXray.code)}
            >
              {copiedKey === 'code' ? <><Check size={12} /> 已复制代码</> : <><Copy size={12} /> 复制到 Colab / 本地运行</>}
            </button>
          </div>
          <pre className="ai-code-block clean">
            <code>{pack.codeXray.code}</code>
          </pre>
          <div className="status-banner ok" style={{ marginTop: 0, fontSize: 13 }}>
            <strong>从滑块到生产力：</strong>{pack.codeXray.takeaway}
          </div>
        </div>
      )}

      {tab === 'socratic' && (
        <div className="ai-suite-body">
          <div style={{ fontSize: 13.2, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            哪一步还没彻底想通？在下面写一句你的困惑（留空则让 AI 主动出题考你），一键复制结构化<strong>苏格拉底伴读 Prompt</strong>，贴进 DeepSeek、ChatGPT、Claude 或豆包即可获得不灌输答案的启发式辅导：
          </div>
          <input
            type="text"
            value={studentQuestion}
            onChange={(e) => setStudentQuestion(e.target.value)}
            placeholder="可选：写下你此刻的卡点，例如“为什么非正交基不能直接积分求系数？”"
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid var(--border-strong)',
              fontSize: 13.3,
            }}
          />
          <pre className="ai-code-block prompt-preview">
            <code>{socraticPrompt}</code>
          </pre>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="lab-btn primary"
              onClick={() => copyText('soc', socraticPrompt)}
            >
              {copiedKey === 'soc' ? <><Check size={13} /> 已复制伴读 Prompt！直接粘贴给任意 AI</> : <><Copy size={13} /> 一键复制苏格拉底伴读 Prompt</>}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

/** 挂载在五步方法论总页与 U20 收官页：一键下载《五步解剖协议》AI Agent Skill (SKILL.md) */
export const PlaybookSkillExporter: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const skillMd = buildBasisMethodologySkillMarkdown();

  const handleCopy = () => {
    navigator.clipboard?.writeText(skillMd).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([skillMd], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SKILL.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="lab-card" id="ai-skill-exporter" style={{ borderColor: '#99f6e4', borderLeft: '4px solid #0d9488' }}>
      <div className="lab-header" style={{ background: 'linear-gradient(90deg, #f0fdfa 0%, #eff6ff 100%)' }}>
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: '#0d9488' }}>
            <Bot size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            AI 原生外挂导出
          </span>
          <h4 className="lab-title">把整本书压缩成一张 AI Agent Skill：让你自己的 AI 助手从此学会《五步解剖协议》！</h4>
        </div>
      </div>
      <div className="lab-body">
        <p style={{ margin: '0 0 12px', fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.68 }}>
          在 AI 时代学方法论的最高境界，是<strong>把你学通的思维框架直接变成你手下 AI Agent 的行动纲领</strong>。
          点击下方按钮即可下载标准格式的 <code>SKILL.md</code>（兼容 Antigravity、Claude Code、Cursor Rules 以及任何大模型的 System Prompt）。以后做科研、读新论文、写仿真代码时挂上它，AI 就会自动按<strong>“定度量 → 找对称 → 查边界与谱 → 算自由度 → 红灯换基”</strong>帮你排查失配隐患！
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <button type="button" className="lab-btn primary" onClick={handleDownload}>
            <Download size={14} /> 下载五步方法论 SKILL.md
          </button>
          <button type="button" className="lab-btn" onClick={handleCopy}>
            {copied ? <><Check size={14} /> 已复制完整 System Prompt</> : <><Copy size={14} /> 复制为 AI 系统提示词</>}
          </button>
          <button type="button" className="lab-btn" onClick={() => setPreviewOpen((v) => !v)}>
            {previewOpen ? '收起协议源码预览' : '预览 SKILL.md 内容'}
          </button>
        </div>
        {previewOpen && (
          <pre className="ai-code-block clean" style={{ marginTop: 12, maxHeight: 320 }}>
            <code>{skillMd}</code>
          </pre>
        )}
      </div>
    </div>
  );
};
