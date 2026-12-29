export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, i);
  return `${val < 10 && i > 0 ? val.toFixed(1) : Math.round(val)} ${units[i]}`;
}

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function sanitizeText(input: string, maxLen = 4000): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, maxLen);
}

/**
 * Safe mathematical expression evaluator (shunting-yard) with zero eval/Function usage.
 */
export function evaluateMathExpression(expr: string): number | null {
  const cleaned = expr.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!cleaned || /[^0-9.+\-*/()^%]/.test(cleaned)) return null;

  const tokens: string[] = [];
  let i = 0;
  while (i < cleaned.length) {
    const ch = cleaned[i]!;
    if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i]!)) {
        num += cleaned[i++];
      }
      if ((num.match(/\./g) || []).length > 1) return null;
      tokens.push(num);
      continue;
    }
    if (
      ch === '-' &&
      (tokens.length === 0 || ['+', '-', '*', '/', '^', '('].includes(tokens[tokens.length - 1]!))
    ) {
      tokens.push('u-');
      i++;
      continue;
    }
    tokens.push(ch);
    i++;
  }

  const prec: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, '^': 3, 'u-': 4 };
  const rightAssoc = new Set(['^', 'u-']);
  const output: string[] = [];
  const ops: string[] = [];

  for (const tok of tokens) {
    if (!Number.isNaN(Number(tok))) {
      output.push(tok);
    } else if (tok === '(') {
      ops.push(tok);
    } else if (tok === ')') {
      while (ops.length && ops[ops.length - 1] !== '(') {
        output.push(ops.pop()!);
      }
      if (!ops.length) return null;
      ops.pop();
    } else if (tok in prec) {
      while (
        ops.length &&
        ops[ops.length - 1] !== '(' &&
        (prec[ops[ops.length - 1]!]! > prec[tok]! ||
          (prec[ops[ops.length - 1]!]! === prec[tok]! && !rightAssoc.has(tok)))
      ) {
        output.push(ops.pop()!);
      }
      ops.push(tok);
    } else {
      return null;
    }
  }
  while (ops.length) {
    const op = ops.pop()!;
    if (op === '(') return null;
    output.push(op);
  }

  const stack: number[] = [];
  for (const tok of output) {
    if (!Number.isNaN(Number(tok))) {
      stack.push(Number(tok));
    } else if (tok === 'u-') {
      const a = stack.pop();
      if (a === undefined) return null;
      stack.push(-a);
    } else {
      const b = stack.pop();
      const a = stack.pop();
      if (a === undefined || b === undefined) return null;
      let res: number;
      switch (tok) {
        case '+':
          res = a + b;
          break;
        case '-':
          res = a - b;
          break;
        case '*':
          res = a * b;
          break;
        case '/':
          if (b === 0) return null;
          res = a / b;
          break;
        case '%':
          if (b === 0) return null;
          res = a % b;
          break;
        case '^':
          res = Math.pow(a, b);
          break;
        default:
          return null;
      }
      if (!Number.isFinite(res)) return null;
      stack.push(res);
    }
  }

  return stack.length === 1 ? stack[0]! : null;
}
