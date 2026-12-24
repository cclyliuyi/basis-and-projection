import React, { useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, Languages, Sparkles, XCircle } from 'lucide-react';
import { CHAPTER_GLOSSARY, PREDICT_BETS, SYMBOL_ROSETTA_ROWS } from '../data/pedagogyPack';
import { useStudyStore } from '../state/studyStore';

/** 每章导读条下方：零痛感“黑话 → 大白话 + 跨界马甲”点选翻译胶囊条 */
export const ChapterGlossaryBar: React.FC<{ chapterId: string }> = ({ chapterId }) => {
  const terms = CHAPTER_GLOSSARY[chapterId];
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [showRosetta, setShowRosetta] = useState(false);

  if (!terms || terms.length === 0) return null;
  const active = activeIdx !== null ? terms[activeIdx] : null;

  return (
    <div className="glossary-strip" aria-label="本章核心术语大白话词典">
      <div className="glossary-strip-top">
        <span className="glossary-strip-label">
          <BookOpen size={13} /> 怕数学/学科黑话？点胶囊看大白话秒懂：
        </span>
        <div className="glossary-pills">
          {terms.map((t, idx) => {
            const isOpen = activeIdx === idx;
            return (
              <button
                key={t.term}
                type="button"
                className={`glossary-pill ${isOpen ? 'active' : ''}`}
                onClick={() => setActiveIdx(isOpen ? null : idx)}
                aria-expanded={isOpen}
              >
                <HelpCircle size={11.5} /> {t.term}
              </button>
            );
          })}
          <button
            type="button"
            className={`glossary-pill rosetta-pill ${showRosetta ? 'active' : ''}`}
            onClick={() => setShowRosetta((v) => !v)}
          >
            <Languages size={12} /> 四大学科符号对照表
          </button>
        </div>
      </div>

      {active && (
        <div className="glossary-explain-box">
          <div>
            <strong>🗣️ 人话直译（{active.term}）：</strong>
            {active.plain}
          </div>
          <div className="glossary-avatars-line">
            <strong>🎭 跨学科同款马甲：</strong>
            {active.avatars}
          </div>
        </div>
      )}

      {showRosetta && (
        <div className="rosetta-box">
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#3730a3', marginBottom: 6 }}>
            🌍 跨学科“罗塞塔石碑”：电类信号 · 线性代数 · 量子力学 · 现代 AI 其实在写同一行式子！
          </div>
          <div className="comparison-table-wrap" style={{ margin: 0 }}>
            <table className="comparison-table" style={{ fontSize: 12.3 }}>
              <thead>
                <tr>
                  <th>底层同一件事</th>
                  <th>📡 信号与通信</th>
                  <th>📐 线性代数</th>
                  <th>⚛️ 量子力学</th>
                  <th>🧠 现代 AI</th>
                </tr>
              </thead>
              <tbody>
                {SYMBOL_ROSETTA_ROWS.map((row) => (
                  <tr key={row.concept}>
                    <td><strong>{row.concept}</strong></td>
                    <td>{row.eeSignal}</td>
                    <td>{row.linearAlg}</td>
                    <td>{row.quantum}</td>
                    <td>{row.modernAi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

/** 关键实验前的 5 秒反直觉押注卡片（Predict–Observe–Explain，消除“看懂了的错觉”） */
export const PredictBetCard: React.FC<{ chapterId: string }> = ({ chapterId }) => {
  const bet = PREDICT_BETS[chapterId];
  const { state, recordPredictBet } = useStudyStore();
  if (!bet) return null;

  const picked = state.predictBets[chapterId];
  const hasPicked = picked !== undefined;
  const isCorrect = picked === bet.answerIdx;

  return (
    <section className="predict-bet-card" aria-label="5 秒直觉押注挑战">
      <div className="predict-bet-head">
        <span className="predict-bet-badge">
          <Sparkles size={12} /> 先押注 · 再拉滑块验证
        </span>
        <span className="predict-bet-sub">
          别急着看答案！花 5 秒凭直觉盲猜一下，猜错被打脸时记忆深 10 倍
        </span>
      </div>
      <div className="predict-bet-q">{bet.question}</div>
      <div className="predict-bet-options">
        {bet.options.map((opt, idx) => {
          let cls = 'predict-opt-btn';
          if (hasPicked) {
            if (idx === bet.answerIdx) cls += ' is-right';
            else if (idx === picked) cls += ' is-wrong';
          }
          return (
            <button
              key={opt}
              type="button"
              className={cls}
              onClick={() => recordPredictBet(chapterId, idx)}
            >
              <span>{opt}</span>
              {hasPicked && idx === bet.answerIdx && <CheckCircle2 size={16} color="#059669" style={{ flexShrink: 0 }} />}
              {hasPicked && idx === picked && idx !== bet.answerIdx && <XCircle size={16} color="#dc2626" style={{ flexShrink: 0 }} />}
            </button>
          );
        })}
      </div>

      {hasPicked && (
        <div className={`predict-punchline ${isCorrect ? 'ok' : 'aha'}`}>
          <strong>
            {isCorrect
              ? '🎯 直觉超准！来看看背后的几何真相：'
              : '⚡ 反直觉暴击（90% 的初学者都会猜错这一题！）：'}
          </strong>{' '}
          {bet.punchline}
        </div>
      )}
    </section>
  );
};
