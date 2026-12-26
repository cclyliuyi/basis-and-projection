import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { searchTextbook, type SearchHit } from '../data/searchIndex';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTarget: (target: SearchHit['target']) => void;
}

const QUICK_TAGS = ['问题导学', '四格照片', '残差', '纸带', '混光镜头', '第一幕综合实验', '平移一格', '傅里叶基', '第二幕综合实验', '环窑', '给鼓加圈', 'SVD', '第三幕综合实验', '独立验管', '补一支话筒', '找回一拍', '时频', '第四幕综合实验', '独立验灯', '核的捷径', '梯度下降', '稀疏双解', '第五幕综合实验', '星点验收', '客流', '手记', 'LoRA', 'RoPE', 'Mamba', '扩散模型', '量子', 'OFDM', 'JPEG', '小波', 'Gibbs'];

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
  onSelectTarget,
}) => {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const hits = useMemo(() => searchTextbook(query, 14), [query]);

  useEffect(() => {
    if (open) {
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIdx]);

  if (!open) return null;

  const choose = (hit: SearchHit) => {
    onSelectTarget(hit.target);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (hits.length > 0 ? (i + 1) % hits.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (hits.length > 0 ? (i - 1 + hits.length) % hits.length : 0));
    } else if (e.key === 'Enter' && hits[activeIdx]) {
      e.preventDefault();
      choose(hits[activeIdx]);
    }
  };

  return (
    <div
      className="search-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="全书概念与实验搜索"
      onClick={onClose}
      onKeyDown={handleKeyDown}
    >
      <div className="search-modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="search-modal-input-row">
          <Search size={18} color="var(--math-signal)" />
          <input
            ref={inputRef}
            type="text"
            className="search-modal-input"
            placeholder="搜任何概念、学科黑话或症状：如 OFDM、量子、简并、LoRA、Mamba、扩散、栅瓣…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="lab-btn"
              style={{ padding: '3px 8px', fontSize: 11.5 }}
              onClick={() => setQuery('')}
            >
              清空
            </button>
          )}
          <button type="button" className="mobile-menu-btn" onClick={onClose} aria-label="关闭搜索">
            <X size={16} />
          </button>
        </div>

        <div className="search-quick-tags">
          <span style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>热门跨界词：</span>
          {QUICK_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              className="search-tag-pill"
              onClick={() => setQuery(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="search-results-list" role="listbox" ref={listRef}>
          {hits.length === 0 ? (
            <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13.8 }}>
              没有找到匹配「{query}」的条目，试试搜“对称”“傅里叶”“SVD”“小波”“注意力”或“噪声”。
            </div>
          ) : (
            hits.map((hit, idx) => {
              const isAct = idx === activeIdx;
              return (
                <button
                  key={hit.id}
                  type="button"
                  role="option"
                  aria-selected={isAct}
                  className={`search-hit-item ${isAct ? 'active' : ''}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => choose(hit)}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      <span className="search-cat-badge">{hit.category}</span>
                      <strong className="search-hit-title">{hit.title}</strong>
                    </div>
                    <div className="search-hit-sub">{hit.subtitle}</div>
                  </div>
                  <ArrowRight size={15} style={{ flexShrink: 0, color: isAct ? 'var(--math-signal)' : 'var(--text-muted)' }} />
                </button>
              );
            })
          )}
        </div>

        <div className="search-modal-footer">
          <span>↑↓ 切换条目 · Enter 打开结果 · Esc 关闭</span>
          <span>Ctrl + K 随时呼出</span>
        </div>
      </div>
    </div>
  );
};
