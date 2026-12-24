import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, Compass, Stethoscope } from 'lucide-react';
import { BASIS_CARDS } from '../../data/basisCards';
import { BLIND_TEST_CASES, PLAYBOOK_STEPS, RED_LIGHT_ROUTES } from '../../data/playbook';
import { PlaybookSkillExporter } from '../AiNativeBlocks';

interface PlaybookViewProps {
  onNavigateChapter: (id: string) => void;
}

export const PlaybookView: React.FC<PlaybookViewProps> = ({ onNavigateChapter }) => {
  const [activeSymptomId, setActiveSymptomId] = useState<string>(RED_LIGHT_ROUTES[0].id);
  const [activeBlindId, setActiveBlindId] = useState<string>(BLIND_TEST_CASES[0].id);

  const activeRoute =
    RED_LIGHT_ROUTES.find((r) => r.id === activeSymptomId) ?? RED_LIGHT_ROUTES[0];
  const activeBlind =
    BLIND_TEST_CASES.find((c) => c.id === activeBlindId) ?? BLIND_TEST_CASES[0];

  return (
    <div className="chapter-container">
      <header className="global-header">
        <div className="hero-meta-row">
          <span className="meta-chip blue">可泛化方法论总纲</span>
          <span className="meta-chip purple">The Basis Playbook</span>
        </div>
        <h1>陌生系统五步解剖协议</h1>
        <p>
          学 20 讲不是为了背 20 个公式，而是把它们压缩成一套可迁移的通用思维引擎：
          遇到任何一门新课、一篇陌生论文或一个新工程系统，按下面 5 步依次解剖。
        </p>
      </header>

      <PlaybookSkillExporter />

      {/* 五步卡片 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 34 }}>
        {PLAYBOOK_STEPS.map((step) => (
          <div
            key={step.num}
            className="id-card"
            style={{ borderLeft: `4px solid ${step.color}`, gap: 8 }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: 6,
                    background: step.color,
                    color: '#fff',
                  }}
                >
                  Step {step.num}
                </span>
                <h3 style={{ margin: 0, fontSize: 18 }}>{step.title}</h3>
                <span className="meta-chip">{step.meta}</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {step.chapters.map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    className="lab-btn"
                    style={{ padding: '2px 8px', fontSize: 11.5 }}
                    onClick={() => onNavigateChapter(cid)}
                  >
                    {cid}
                  </button>
                ))}
              </div>
            </div>

            <p style={{ margin: '2px 0', fontWeight: 600, fontSize: 15, color: 'var(--text-primary)' }}>
              核心追问：{step.question}
            </p>
            <ul style={{ margin: '2px 0', paddingLeft: 20, fontSize: 13.8, color: 'var(--text-secondary)' }}>
              {step.actions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <div style={{ fontSize: 12.8, color: 'var(--math-error)', marginTop: 2 }}>
              <AlertTriangle size={13} style={{ verticalAlign: -2, marginRight: 5 }} />
              <strong>常见误区：</strong>
              {step.trap}
            </div>
          </div>
        ))}
      </div>

      {/* 交互式失效红灯路由诊断器 */}
      <div className="lab-card" id="playbook-router">
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge" style={{ background: '#dc2626' }}>
              <Stethoscope size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
              换基诊断器
            </span>
            <h4 className="lab-title">失效红灯 → 换基路由：点选你遇到的症状</h4>
          </div>
        </div>
        <div className="lab-body">
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {RED_LIGHT_ROUTES.map((route) => {
                const active = route.id === activeRoute.id;
                return (
                  <button
                    key={route.id}
                    type="button"
                    className={`lab-btn ${active ? 'danger-active' : ''}`}
                    style={{ justifyContent: 'space-between', textAlign: 'left', padding: '9px 12px' }}
                    onClick={() => setActiveSymptomId(route.id)}
                  >
                    <span>{route.label}</span>
                    <ArrowRight size={14} />
                  </button>
                );
              })}
            </div>

            <div
              style={{
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div>
                <div className="metric-label">典型症状</div>
                <p style={{ margin: '4px 0 0', fontSize: 14 }}>{activeRoute.symptom}</p>
              </div>
              <div>
                <div className="metric-label">根因诊断</div>
                <p style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 600 }}>{activeRoute.diagnosis}</p>
              </div>
              <div className="status-banner ok" style={{ marginTop: 0 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8 }}>推荐换基路线</div>
                <div style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>{activeRoute.routeTo}</div>
              </div>
              <div>
                <div className="metric-label" style={{ marginBottom: 6 }}>相关基函数身份证</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {activeRoute.targetBasisIds.map((bid) => {
                    const card = BASIS_CARDS.find((c) => c.id === bid);
                    return (
                      <span key={bid} className="meta-chip blue">
                        {bid} · {card?.name ?? bid}
                      </span>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="metric-label" style={{ marginBottom: 6 }}>对应深入章节</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {activeRoute.targetChapters.map((cid) => (
                    <button
                      key={cid}
                      type="button"
                      className="lab-btn primary"
                      onClick={() => onNavigateChapter(cid)}
                    >
                      打开 {cid} <ArrowRight size={13} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 陌生领域盲测工作坊 */}
      <div className="lab-card">
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge" style={{ background: '#0f766e' }}>
              <Compass size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
              泛化验证
            </span>
            <h4 className="lab-title">陌生领域盲测工作坊：用五步协议拆解教材外的新问题</h4>
          </div>
        </div>
        <div className="lab-body">
          <div className="seg-group" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
            {BLIND_TEST_CASES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`seg-btn ${activeBlindId === c.id ? 'active' : ''}`}
                onClick={() => setActiveBlindId(c.id)}
              >
                {c.domain} · {c.title.slice(0, 12)}…
              </button>
            ))}
          </div>

          <h3 style={{ margin: '0 0 4px', fontSize: 18 }}>{activeBlind.title}</h3>
          <p style={{ margin: '0 0 14px', fontSize: 14.5, color: 'var(--text-secondary)' }}>
            {activeBlind.summary}
          </p>
          <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14.2, lineHeight: 1.85 }}>
            {activeBlind.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
};
