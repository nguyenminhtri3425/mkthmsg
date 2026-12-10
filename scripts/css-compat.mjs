// Đổi light-dark(a, b) thành CSS kiểu cũ để nút sáng/tối chạy cả trên trình duyệt cũ
// (Safari < 17.5, Chrome < 123 không hiểu light-dark()).
// Mỗi rule có light-dark được giữ giá trị sáng, ngay sau đó thêm bản tối:
//   - khi người dùng chọn Tối:            :where(:root[data-theme="dark"]) <selector>
//   - khi để Theo hệ thống và máy đang tối: @media (prefers-color-scheme: dark) { :where(:root:not([data-theme="light"])) <selector> }
// :where() không làm tăng độ ưu tiên, và bản tối đặt ngay sau rule gốc, nên thứ tự cascade giữ như cũ.

/** Thay mọi light-dark(a, b) trong chuỗi bằng a (pick = 0) hoặc b (pick = 1). */
export function resolve(value, pick) {
  let out = '', i = 0;
  for (;;) {
    const j = value.indexOf('light-dark(', i);
    if (j < 0) return out + value.slice(i);
    out += value.slice(i, j);
    let k = j + 'light-dark('.length, depth = 0, comma = -1;
    for (; k < value.length; k++) {
      const c = value[k];
      if (c === '(') depth++;
      else if (c === ')') { if (depth === 0) break; depth--; }
      else if (c === ',' && depth === 0 && comma < 0) comma = k;
    }
    if (comma < 0 || k >= value.length) throw new Error('light-dark() sai cú pháp: ' + value.slice(j, j + 80));
    const parts = [value.slice(j + 11, comma), value.slice(comma + 1, k)];
    out += resolve(parts[pick].trim(), pick);
    i = k + 1;
  }
}

function splitTop(s, sep) {
  const out = []; let depth = 0, start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === sep && depth === 0) { out.push(s.slice(start, i)); start = i + 1; }
  }
  out.push(s.slice(start));
  return out;
}

function scope(sel, root) {
  return splitTop(sel, ',').map((x) => {
    x = x.trim();
    const m = /^(:root|html)(?![\w-])/.exec(x);
    return m ? m[1] + ':where(' + root.slice(5) + ')' + x.slice(m[1].length) : ':where(' + root + ') ' + x;
  }).join(', ');
}

function darkRule(sel, body) {
  const decls = splitTop(body, ';').filter((d) => d.includes('light-dark(')).map((d) => d.trim() && resolve(d.trim(), 1)).filter(Boolean);
  if (!decls.length) return '';
  const b = ' { ' + decls.join('; ') + '; }';
  return '\n' + scope(sel, ':root[data-theme="dark"]') + b +
    '\n@media (prefers-color-scheme: dark) { ' + scope(sel, ':root:not([data-theme="light"])') + b + ' }';
}

/** Đọc từ vị trí i một khối {...} cân bằng ngoặc; trả về [nội dung, vị trí sau '}']. */
function block(css, i) {
  let depth = 1, k = i;
  for (; k < css.length && depth; k++) {
    if (css.startsWith('/*', k)) { k = css.indexOf('*/', k + 2) + 1; continue; }
    if (css[k] === '{') depth++;
    else if (css[k] === '}') depth--;
  }
  return [css.slice(i, k - 1), k];
}

export function compat(css, inKeyframes) {
  let out = '', i = 0;
  while (i < css.length) {
    if (css.startsWith('/*', i)) { const e = css.indexOf('*/', i + 2) + 2; out += css.slice(i, e); i = e; continue; }
    const open = css.indexOf('{', i);
    if (open < 0) { out += css.slice(i); break; }
    const close = css.indexOf('}', i);
    if (close >= 0 && close < open) { out += css.slice(i, close + 1); i = close + 1; continue; }
    const prelude = css.slice(i, open);
    const [body, next] = block(css, open + 1);
    const p = prelude.trim();
    if (p.startsWith('@')) {
      const kf = /^@(-webkit-)?keyframes/.test(p);
      out += prelude + '{' + (body.includes('{') ? compat(body, kf) : resolve(body, 0)) + '}';
    } else {
      out += prelude + '{' + resolve(body, 0) + '}' + (!inKeyframes && body.includes('light-dark(') ? darkRule(p.replace(/\/\*[\s\S]*?\*\//g, '').trim(), body) : '');
    }
    i = next;
  }
  if (out.includes('light-dark(')) throw new Error('Còn light-dark() chưa chuyển được');
  return out;
}
