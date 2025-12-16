// Web Highlighter - 网页高亮工具
(function() {
  'use strict';

  const COLORS = {
    yellow: '#ffeb3b',
    green: '#a5d6a7',
    blue: '#90caf9',
    pink: '#f48fb1',
    orange: '#ffcc80'
  };

  let currentColor = 'yellow';
  let panel = null;

  // 创建控制面板
  function createPanel() {
    if (panel) return;

    panel = document.createElement('div');
    panel.id = 'wh-panel';
    panel.innerHTML = `
      <div class="wh-header">
        <span>Highlighter</span>
        <button class="wh-close">×</button>
      </div>
      <div class="wh-colors">
        ${Object.entries(COLORS).map(([name, color]) =>
          `<div class="wh-color ${name === currentColor ? 'active' : ''}" data-color="${name}" style="background:${color}"></div>`
        ).join('')}
      </div>
      <div class="wh-buttons">
        <button class="wh-btn wh-highlight">高亮选中</button>
        <button class="wh-btn wh-clear">清除全部</button>
      </div>
    `;
    document.body.appendChild(panel);

    // 事件绑定
    panel.querySelector('.wh-close').onclick = () => panel.classList.remove('show');

    panel.querySelectorAll('.wh-color').forEach(el => {
      el.onclick = () => {
        panel.querySelectorAll('.wh-color').forEach(c => c.classList.remove('active'));
        el.classList.add('active');
        currentColor = el.dataset.color;
      };
    });

    panel.querySelector('.wh-highlight').onclick = highlightSelection;
    panel.querySelector('.wh-clear').onclick = clearAllHighlights;
  }

  // 高亮选中文字
  function highlightSelection() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount) {
      return;
    }

    const range = selection.getRangeAt(0);

    // 检查是否跨越多个节点
    if (range.startContainer === range.endContainer && range.startContainer.nodeType === Node.TEXT_NODE) {
      // 简单情况：同一个文本节点内
      const span = document.createElement('span');
      span.className = 'wh-marked';
      span.style.backgroundColor = COLORS[currentColor];
      span.dataset.color = currentColor;
      range.surroundContents(span);
    } else {
      // 复杂情况：遍历所有文本节点分别高亮
      const textNodes = getTextNodesInRange(range);
      textNodes.forEach(({ node, start, end }) => {
        const text = node.textContent;
        if (start >= end) return;

        const before = text.slice(0, start);
        const middle = text.slice(start, end);
        const after = text.slice(end);

        const span = document.createElement('span');
        span.className = 'wh-marked';
        span.style.backgroundColor = COLORS[currentColor];
        span.dataset.color = currentColor;
        span.textContent = middle;

        const parent = node.parentNode;
        if (after) {
          parent.insertBefore(document.createTextNode(after), node.nextSibling);
        }
        parent.insertBefore(span, node.nextSibling);
        if (before) {
          parent.insertBefore(document.createTextNode(before), span);
        }
        parent.removeChild(node);
      });
    }
    selection.removeAllRanges();
  }

  // 获取range内的所有文本节点及其选中范围
  function getTextNodesInRange(range) {
    const result = [];
    const walker = document.createTreeWalker(
      range.commonAncestorContainer,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );

    let node;
    while (node = walker.nextNode()) {
      if (!range.intersectsNode(node)) continue;

      let start = 0;
      let end = node.textContent.length;

      if (node === range.startContainer) {
        start = range.startOffset;
      }
      if (node === range.endContainer) {
        end = range.endOffset;
      }

      if (start < end && node.textContent.slice(start, end).trim()) {
        result.push({ node, start, end });
      }
    }
    return result;
  }

  // 清除所有高亮
  function clearAllHighlights() {
    document.querySelectorAll('.wh-marked').forEach(el => {
      const parent = el.parentNode;
      while (el.firstChild) {
        parent.insertBefore(el.firstChild, el);
      }
      parent.removeChild(el);
    });
  }

  // 右键删除单个高亮
  document.addEventListener('contextmenu', (e) => {
    if (e.target.classList.contains('wh-marked')) {
      e.preventDefault();
      const el = e.target;
      const parent = el.parentNode;
      while (el.firstChild) {
        parent.insertBefore(el.firstChild, el);
      }
      parent.removeChild(el);
    }
  });

  // 选中文字后显示面板
  document.addEventListener('mouseup', (e) => {
    setTimeout(() => {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && selection.toString().trim()) {
        createPanel();
        panel.classList.add('show');
      }
    }, 10);
  });

  // 点击面板外关闭
  document.addEventListener('mousedown', (e) => {
    if (panel && !panel.contains(e.target)) {
      panel.classList.remove('show');
    }
  });

})();
