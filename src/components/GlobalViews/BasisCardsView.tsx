import React, { useMemo, useState } from 'react';
import { Check, Eye, Lock, X } from 'lucide-react';
import { BASIS_CARDS, SUPPORT_LABELS, type SupportKind } from '../../data/basisCards';
import { useStudyStore } from '../../state/studyStore';
import { MathTex } from '../MathTex';

interface BasisCardsViewProps {
  onNavigateChapter: (id: string) => void;
}

export const BasisCardsView: React.FC<BasisCardsViewProps> = ({ onNavigateChapter }) => {
  const { unlockedCardIds } = useStudyStore();
  const [supportFilter, setSupportFilter] = useState<SupportKind | 'all'>('all');
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);
  const [previewAllUnlocked, setPreviewAllUnlocked] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(['B01', 'B03', 'B04']);

  const isCardOpen = (id: string) => previewAllUnlocked || unlockedCardIds.has(id);

  const filtered = useMemo(() => {
    return BASIS_CARDS.filter((c) => {
      if (supportFilter !== 'all' && c.support !== supportFilter) return false;
      if (onlyUnlocked && !unlockedCardIds.has(c.id)) return false;
      return true;
    });
  }, [supportFilter, onlyUnlocked, unlockedCardIds]);

  const compareCards = useMemo(
    () => BASIS_CARDS.filter((c) => selectedIds.includes(c.id)),
    [selectedIds],
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <div className="chapter-container">
      <header className="global-header">
        <div className="hero-meta-row">
          <span className="meta-chip purple">全局活页工具 · 基函数选型身份证</span>
          <span className="meta-chip green">已亲手探索解锁 {unlockedCardIds.size} / {BASIS_CARDS.length} 张</span>
        </div>
        <h1>基函数选型身份证活页库</h1>
        <p>
          随着你逐讲阅读教材，对应章节的基函数身份证会自动点亮入库（进度保存在浏览器本地，刷新不丢）。
          每张卡片统一用 6 栏归纳它的脾气与红灯边界；勾选任意 2–3 张即可并排横向对比。
        </p>
      </header>

      <div className="lab-controls">
        <div className="seg-group" role="tablist" aria-label="按支撑特征筛选">
          {(Object.keys(SUPPORT_LABELS) as (SupportKind | 'all')[]).map((k) => (
            <button
              key={k}
              type="button"
              className={`seg-btn ${supportFilter === k ? 'active' : ''}`}
              onClick={() => setSupportFilter(k)}
            >
              {SUPPORT_LABELS[k]}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`lab-btn ${onlyUnlocked ? 'success-active' : ''}`}
          onClick={() => setOnlyUnlocked((v) => !v)}
        >
          {onlyUnlocked ? '只看已探索解锁 ✓' : '显示全部（含待探索预告）'}
        </button>

        {unlockedCardIds.size < BASIS_CARDS.length && (
          <button
            type="button"
            className={`lab-btn ${previewAllUnlocked ? 'active' : ''}`}
            onClick={() => setPreviewAllUnlocked((v) => !v)}
          >
            <Eye size={13} /> {previewAllUnlocked ? '退出全开剧透' : '一键临时点亮全部 16 张'}
          </button>
        )}
      </div>

      {compareCards.length >= 2 && (
        <div className="lab-card" style={{ marginTop: 8, marginBottom: 24 }}>
          <div className="lab-header">
            <div className="lab-title-group">
              <span className="lab-badge" style={{ background: '#7c3aed' }}>
                并排对比
              </span>
              <h4 className="lab-title">已选 {compareCards.length} 张身份证横向对比（最多 3 张）</h4>
            </div>
            <button type="button" className="lab-btn" onClick={() => setSelectedIds([])}>
              <X size={14} /> 清空对比
            </button>
          </div>
          <div className="lab-body" style={{ padding: 0 }}>
            <div className="comparison-table-wrap" style={{ margin: 0, border: 'none' }}>
              <table className="comparison-table">
                <thead>
                  <tr>
                    <th style={{ width: 110 }}>对比维度</th>
                    {compareCards.map((c) => (
                      <th key={c.id} style={{ borderTop: `3px solid ${c.accentColor}` }}>
                        {c.id} · {c.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>典型形式</strong></td>
                    {compareCards.map((c) => (
                      <td key={c.id}>
                        <MathTex tex={c.formula} />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td><strong>来源机制</strong></td>
                    {compareCards.map((c) => (
                      <td key={c.id}>{c.origin}</td>
                    ))}
                  </tr>
                  <tr>
                    <td><strong>对角化/化简</strong></td>
                    {compareCards.map((c) => (
                      <td key={c.id}>{c.diagonalizes}</td>
                    ))}
                  </tr>
                  <tr>
                    <td><strong>支撑特征</strong></td>
                    {compareCards.map((c) => (
                      <td key={c.id}>{c.supportLabel}</td>
                    ))}
                  </tr>
                  <tr>
                    <td><strong>擅长结构</strong></td>
                    {compareCards.map((c) => (
                      <td key={c.id}>{c.excelsAt}</td>
                    ))}
                  </tr>
                  <tr>
                    <td><strong style={{ color: 'var(--math-error)' }}>失效红灯</strong></td>
                    {compareCards.map((c) => (
                      <td key={c.id}>{c.redLight}</td>
                    ))}
                  </tr>
                  <tr>
                    <td><strong>跨域化身</strong></td>
                    {compareCards.map((c) => (
                      <td key={c.id}>{c.avatars}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className="id-cards-grid">
        {filtered.map((card) => {
          const isSelected = selectedIds.includes(card.id);
          const unlocked = isCardOpen(card.id);
          return (
            <div
              key={card.id}
              className={`id-card ${isSelected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`}
              style={{ borderTop: `3px solid ${card.accentColor}` }}
            >
              <div className="id-card-top">
                <div>
                  <div className="id-card-code">
                    {card.id} · {card.supportLabel}
                  </div>
                  <h3 className="id-card-name">{card.name}</h3>
                </div>
                <button
                  type="button"
                  className={`lab-btn ${isSelected ? 'active' : ''}`}
                  style={{ padding: '4px 9px', fontSize: 11.5 }}
                  onClick={() => toggleSelect(card.id)}
                >
                  {isSelected ? (
                    <>
                      <Check size={12} /> 已选
                    </>
                  ) : (
                    '对比'
                  )}
                </button>
              </div>

              <div style={{ padding: '6px 10px', background: 'var(--bg-subtle)', borderRadius: 6, fontSize: 13 }}>
                <MathTex tex={card.formula} />
              </div>

              <div className="id-card-field">
                <strong>来源：</strong>
                {card.origin}
              </div>
              <div className="id-card-field">
                <strong>对角化：</strong>
                {card.diagonalizes}
              </div>
              <div className="id-card-field">
                <strong>擅长：</strong>
                {card.excelsAt}
              </div>
              <div className="id-card-field">
                <strong style={{ color: 'var(--math-error)' }}>失效红灯：</strong>
                {card.redLight}
              </div>
              <div className="id-card-field">
                <strong>跨域化身：</strong>
                {card.avatars}
              </div>

              <div style={{ marginTop: 'auto', paddingTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`meta-chip ${unlockedCardIds.has(card.id) ? 'green' : ''}`} style={{ fontSize: 11 }}>
                  {unlockedCardIds.has(card.id) ? (
                    `已在 ${card.unlockedIn} 解锁 ✓`
                  ) : (
                    <>
                      <Lock size={11} /> 读到 {card.unlockedIn} 自动解锁
                    </>
                  )}
                </span>
                <button
                  type="button"
                  className="lab-btn"
                  style={{ padding: '3px 9px', fontSize: 11.5 }}
                  onClick={() => onNavigateChapter(card.unlockedIn.split(' ')[0].split('–')[0])}
                >
                  前往解锁
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
