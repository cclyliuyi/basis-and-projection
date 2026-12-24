import React, { useState } from 'react';
import { BookOpenCheck, ChevronDown, ChevronRight } from 'lucide-react';

interface ProofBoxProps {
  title: string;
  children: React.ReactNode;
}

export const ProofBox: React.FC<ProofBoxProps> = ({ title, children }) => (
  <section className="proof-box" aria-label={title}>
    <div className="proof-header">
      <BookOpenCheck size={16} />
      <span>完整证明 · {title}</span>
    </div>
    {children}
    <div className="proof-qed">证毕 ∎</div>
  </section>
);

interface CollapsibleCardProps {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export const CollapsibleCard: React.FC<CollapsibleCardProps> = ({
  title,
  defaultOpen = false,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="collapsible-card">
      <button
        type="button"
        className="collapsible-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span>{title}</span>
        {open ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
      </button>
      {open && <div className="collapsible-body">{children}</div>}
    </div>
  );
};

export interface LadderQuestion {
  level: string;
  question: string;
  hint: React.ReactNode;
}

export const QuestionLadder: React.FC<{ items: LadderQuestion[] }> = ({ items }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  return (
    <div className="ladder-list">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div className="ladder-item" key={item.level}>
            <button
              type="button"
              className="ladder-head"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
            >
              <span className="ladder-level">{item.level}</span>
              <span className="ladder-q">{item.question}</span>
              {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            {isOpen && <div className="ladder-answer">{item.hint}</div>}
          </div>
        );
      })}
    </div>
  );
};
