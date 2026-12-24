import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTexProps {
  tex: string;
  display?: boolean;
  className?: string;
}

const GB_MACROS: Record<string, string> = {
  '\\dd': '\\mathrm{d}',
  '\\ee': '\\mathrm{e}',
  '\\jj': '\\mathrm{j}',
  '\\T': '\\mathrm{T}',
  '\\H': '\\mathrm{H}',
  '\\Ltwo': '\\mathrm{L}^2',
  '\\Lone': '\\mathrm{L}^1',
  '\\SNR': '\\mathrm{SNR}',
  '\\E': '\\mathrm{E}',
};

/**
 * 依据 GB/T 3102.11 规范预处理 TeX：
 * 将独立的圆周率常数 \pi 自动标记为正体类 gb-upright，
 * 确保变量保持斜体、所有常数与微分算子严格正体。
 */
function preprocessGbTex(raw: string): string {
  return raw.replace(/\\pi(?![a-zA-Z])/g, '\\htmlClass{gb-upright}{\\pi}');
}

export const MathTex: React.FC<MathTexProps> = ({ tex, display = false, className }) => {
  const html = useMemo(() => {
    const processed = preprocessGbTex(tex);
    try {
      return katex.renderToString(processed, {
        displayMode: display,
        throwOnError: false,
        strict: 'ignore',
        trust: (ctx) => ctx.command === '\\htmlClass',
        macros: GB_MACROS,
      });
    } catch {
      return tex;
    }
  }, [tex, display]);

  if (display) {
    return (
      <div
        className={`math-display ${className ?? ''}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
};

export type TokenTone = 'signal' | 'basis' | 'proj' | 'error' | 'accent';

interface LinkedTokenProps {
  id: string;
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
  tone: TokenTone;
  tex: string;
  title?: string;
}

/** 可与画布交互联动的公式符号片段 */
export const LinkedToken: React.FC<LinkedTokenProps> = ({
  id,
  activeId,
  onActiveChange,
  tone,
  tex,
  title,
}) => {
  const isActive = activeId === id;
  return (
    <span
      role="button"
      tabIndex={0}
      title={title}
      className={`linked-token ${tone} ${isActive ? 'is-active' : ''}`}
      onMouseEnter={() => onActiveChange(id)}
      onMouseLeave={() => onActiveChange(null)}
      onFocus={() => onActiveChange(id)}
      onBlur={() => onActiveChange(null)}
      onClick={() => onActiveChange(isActive ? null : id)}
    >
      <MathTex tex={tex} />
    </span>
  );
};
