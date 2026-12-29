(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function drawGateSymbol(type, width, height, state) {
    const svgEl = LogicLab.utils.dom.svgEl;
    const g = svgEl('g', { class: 'gate-symbol' });
    const hMid = height / 2;
    const padX = 12;

    switch (type) {
      case 'AND': {
        const right = width - 12;
        const arcR = (height - 8) / 2;
        const flatEnd = Math.max(padX + 18, right - arcR);
        const path = [
          `M ${padX} 4`,
          `L ${flatEnd} 4`,
          `A ${arcR} ${arcR} 0 0 1 ${flatEnd} ${height - 4}`,
          `L ${padX} ${height - 4}`,
          'Z'
        ].join(' ');
        g.appendChild(svgEl('path', { d: path, class: 'gate-body' }));
        g.appendChild(svgEl('line', { x1: right, y1: hMid, x2: width, y2: hMid, class: 'gate-lead' }));
        g.appendChild(svgEl('text', { x: padX + (flatEnd - padX) * 0.52, y: hMid + 4, class: 'gate-label', 'text-anchor': 'middle' }, 'AND'));
        break;
      }

      case 'NAND': {
        const bubbleR = 5;
        const right = width - 12 - bubbleR * 2;
        const arcR = (height - 8) / 2;
        const flatEnd = Math.max(padX + 16, right - arcR);
        const path = [
          `M ${padX} 4`,
          `L ${flatEnd} 4`,
          `A ${arcR} ${arcR} 0 0 1 ${flatEnd} ${height - 4}`,
          `L ${padX} ${height - 4}`,
          'Z'
        ].join(' ');
        g.appendChild(svgEl('path', { d: path, class: 'gate-body' }));
        g.appendChild(svgEl('circle', { cx: right + bubbleR, cy: hMid, r: bubbleR, class: 'gate-bubble' }));
        g.appendChild(svgEl('line', { x1: right + bubbleR * 2, y1: hMid, x2: width, y2: hMid, class: 'gate-lead' }));
        g.appendChild(svgEl('text', { x: padX + (flatEnd - padX) * 0.52, y: hMid + 4, class: 'gate-label', 'text-anchor': 'middle' }, 'NAND'));
        break;
      }

      case 'OR': {
        const right = width - 10;
        const path = [
          `M ${padX} 4`,
          `Q ${padX + 26} 4 ${right} ${hMid}`,
          `Q ${padX + 26} ${height - 4} ${padX} ${height - 4}`,
          `Q ${padX + 14} ${hMid} ${padX} 4`,
          'Z'
        ].join(' ');
        g.appendChild(svgEl('path', { d: path, class: 'gate-body' }));
        g.appendChild(svgEl('line', { x1: right, y1: hMid, x2: width, y2: hMid, class: 'gate-lead' }));
        g.appendChild(svgEl('text', { x: width * 0.45, y: hMid + 4, class: 'gate-label', 'text-anchor': 'middle' }, 'OR'));
        break;
      }

      case 'NOR': {
        const bubbleR = 5;
        const right = width - 10 - bubbleR * 2;
        const path = [
          `M ${padX} 4`,
          `Q ${padX + 26} 4 ${right} ${hMid}`,
          `Q ${padX + 26} ${height - 4} ${padX} ${height - 4}`,
          `Q ${padX + 14} ${hMid} ${padX} 4`,
          'Z'
        ].join(' ');
        g.appendChild(svgEl('path', { d: path, class: 'gate-body' }));
        g.appendChild(svgEl('circle', { cx: right + bubbleR, cy: hMid, r: bubbleR, class: 'gate-bubble' }));
        g.appendChild(svgEl('line', { x1: right + bubbleR * 2, y1: hMid, x2: width, y2: hMid, class: 'gate-lead' }));
        g.appendChild(svgEl('text', { x: width * 0.42, y: hMid + 4, class: 'gate-label', 'text-anchor': 'middle' }, 'NOR'));
        break;
      }

      case 'XOR': {
        const bodyStart = padX + 7;
        const right = width - 10;
        const arc = `M ${padX - 1} 4 Q ${padX + 13} ${hMid} ${padX - 1} ${height - 4}`;
        const path = [
          `M ${bodyStart} 4`,
          `Q ${bodyStart + 26} 4 ${right} ${hMid}`,
          `Q ${bodyStart + 26} ${height - 4} ${bodyStart} ${height - 4}`,
          `Q ${bodyStart + 14} ${hMid} ${bodyStart} 4`,
          'Z'
        ].join(' ');
        g.appendChild(svgEl('path', { d: arc, class: 'gate-xor-arc' }));
        g.appendChild(svgEl('path', { d: path, class: 'gate-body' }));
        g.appendChild(svgEl('line', { x1: right, y1: hMid, x2: width, y2: hMid, class: 'gate-lead' }));
        g.appendChild(svgEl('text', { x: width * 0.49, y: hMid + 4, class: 'gate-label', 'text-anchor': 'middle' }, 'XOR'));
        break;
      }

      case 'XNOR': {
        const bubbleR = 5;
        const bodyStart = padX + 7;
        const right = width - 10 - bubbleR * 2;
        const arc = `M ${padX - 1} 4 Q ${padX + 13} ${hMid} ${padX - 1} ${height - 4}`;
        const path = [
          `M ${bodyStart} 4`,
          `Q ${bodyStart + 26} 4 ${right} ${hMid}`,
          `Q ${bodyStart + 26} ${height - 4} ${bodyStart} ${height - 4}`,
          `Q ${bodyStart + 14} ${hMid} ${bodyStart} 4`,
          'Z'
        ].join(' ');
        g.appendChild(svgEl('path', { d: arc, class: 'gate-xor-arc' }));
        g.appendChild(svgEl('path', { d: path, class: 'gate-body' }));
        g.appendChild(svgEl('circle', { cx: right + bubbleR, cy: hMid, r: bubbleR, class: 'gate-bubble' }));
        g.appendChild(svgEl('line', { x1: right + bubbleR * 2, y1: hMid, x2: width, y2: hMid, class: 'gate-lead' }));
        g.appendChild(svgEl('text', { x: width * 0.45, y: hMid + 4, class: 'gate-label', 'text-anchor': 'middle' }, 'XNOR'));
        break;
      }

      case 'NOT': {
        const bubbleR = 5;
        const tipX = width - 12 - bubbleR * 2;
        g.appendChild(svgEl('polygon', {
          points: `${padX},5 ${tipX},${hMid} ${padX},${height - 5}`,
          class: 'gate-body'
        }));
        g.appendChild(svgEl('circle', { cx: tipX + bubbleR, cy: hMid, r: bubbleR, class: 'gate-bubble' }));
        g.appendChild(svgEl('line', { x1: tipX + bubbleR * 2, y1: hMid, x2: width, y2: hMid, class: 'gate-lead' }));
        g.appendChild(svgEl('text', { x: padX + (tipX - padX) * 0.36, y: hMid + 3.5, class: 'gate-label gate-label-sm', 'text-anchor': 'middle' }, '1'));
        break;
      }

      case 'BUF': {
        const tipX = width - 14;
        g.appendChild(svgEl('polygon', {
          points: `${padX},5 ${tipX},${hMid} ${padX},${height - 5}`,
          class: 'gate-body'
        }));
        g.appendChild(svgEl('line', { x1: tipX, y1: hMid, x2: width, y2: hMid, class: 'gate-lead' }));
        g.appendChild(svgEl('text', { x: padX + (tipX - padX) * 0.34, y: hMid + 3.5, class: 'gate-label gate-label-sm', 'text-anchor': 'middle' }, 'BUF'));
        break;
      }

      case 'INPUT': {
        const isHigh = state && state.value === 1;
        g.appendChild(svgEl('rect', {
          x: 2,
          y: 4,
          width: width - 12,
          height: height - 8,
          rx: 9,
          class: `io-body io-input ${isHigh ? 'io-high' : 'io-low'}`
        }));
        // Toggle pill
        const trackX = 12;
        const trackY = hMid - 9;
        g.appendChild(svgEl('rect', {
          x: trackX,
          y: trackY,
          width: 32,
          height: 18,
          rx: 9,
          class: `switch-track ${isHigh ? 'is-on' : ''}`
        }));
        g.appendChild(svgEl('circle', {
          cx: isHigh ? trackX + 23 : trackX + 9,
          cy: hMid,
          r: 6.5,
          class: 'switch-thumb'
        }));
        g.appendChild(svgEl('text', {
          x: width - 22,
          y: hMid + 4.5,
          class: `io-bit ${isHigh ? 'is-high' : ''}`,
          'text-anchor': 'middle'
        }, isHigh ? '1' : '0'));
        g.appendChild(svgEl('line', { x1: width - 10, y1: hMid, x2: width, y2: hMid, class: 'gate-lead' }));
        break;
      }

      case 'CLOCK': {
        const isHigh = state && state.value === 1;
        g.appendChild(svgEl('rect', {
          x: 2,
          y: 4,
          width: width - 12,
          height: height - 8,
          rx: 9,
          class: `io-body io-clock ${isHigh ? 'io-high' : 'io-low'}`
        }));
        g.appendChild(svgEl('path', {
          d: `M 14 ${hMid + 6} L 14 ${hMid - 6} L 24 ${hMid - 6} L 24 ${hMid + 6} L 34 ${hMid + 6} L 34 ${hMid - 6} L 44 ${hMid - 6} L 44 ${hMid + 6}`,
          class: `clock-wave ${isHigh ? 'is-high' : ''}`
        }));
        g.appendChild(svgEl('text', {
          x: width - 20,
          y: hMid + 4.5,
          class: `io-bit ${isHigh ? 'is-high' : ''}`,
          'text-anchor': 'middle'
        }, isHigh ? '1' : '0'));
        g.appendChild(svgEl('line', { x1: width - 10, y1: hMid, x2: width, y2: hMid, class: 'gate-lead' }));
        break;
      }

      case 'OUTPUT': {
        const isHigh = state && state.value === 1;
        const isUnknown = state && (state.value === null || state.value === undefined);
        g.appendChild(svgEl('line', { x1: 0, y1: hMid, x2: 12, y2: hMid, class: 'gate-lead' }));
        g.appendChild(svgEl('rect', {
          x: 12,
          y: 4,
          width: width - 14,
          height: height - 8,
          rx: 18,
          class: `io-body io-output ${isHigh ? 'io-high' : (isUnknown ? 'io-unknown' : 'io-low')}`
        }));
        g.appendChild(svgEl('circle', {
          cx: 32,
          cy: hMid,
          r: 10,
          class: `led-bulb ${isHigh ? 'led-on' : (isUnknown ? 'led-unknown' : 'led-off')}`,
          fill: isHigh ? 'url(#led-on-grad)' : 'url(#led-off-grad)'
        }));
        g.appendChild(svgEl('text', {
          x: 56,
          y: hMid + 4.5,
          class: `io-bit ${isHigh ? 'is-high' : (isUnknown ? 'is-unknown' : '')}`,
          'text-anchor': 'middle'
        }, isHigh ? '1' : (isUnknown ? 'X' : '0')));
        break;
      }

      case 'NOTE': {
        g.appendChild(svgEl('rect', {
          x: 0,
          y: 0,
          width,
          height,
          rx: 6,
          class: 'note-box'
        }));
        break;
      }

      default:
        g.appendChild(svgEl('rect', { x: 4, y: 4, width: width - 8, height: height - 8, rx: 6, class: 'gate-body' }));
    }

    return g;
  }

  function createPaletteIcon(type) {
    const svgEl = LogicLab.utils.dom.svgEl;
    const meta = LogicLab.constants.GATE_TYPES[type];
    const w = meta ? meta.width : 84;
    const h = meta ? meta.height : 52;
    const svg = svgEl('svg', {
      viewBox: `-2 -2 ${w + 4} ${h + 4}`,
      class: 'palette-icon-svg',
      'aria-hidden': 'true'
    });
    svg.appendChild(drawGateSymbol(type, w, h, { value: type === 'INPUT' ? 1 : 0 }));
    return svg;
  }

  LogicLab.svg.symbols = {
    drawGateSymbol,
    createPaletteIcon
  };
})(typeof window !== 'undefined' ? window : globalThis);
