(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function buildDefs() {
    const svgEl = LogicLab.utils.dom.svgEl;
    const gridSize = LogicLab.constants.GRID_SIZE;
    const majorSize = gridSize * 5;

    const defs = svgEl('defs', {}, [
      // Minor dot grid
      svgEl('pattern', {
        id: 'grid-dots',
        width: gridSize,
        height: gridSize,
        patternUnits: 'userSpaceOnUse'
      }, [
        svgEl('circle', {
          cx: 1,
          cy: 1,
          r: 1.1,
          class: 'grid-dot'
        })
      ]),

      // Major engineering grid
      svgEl('pattern', {
        id: 'grid-lines',
        width: majorSize,
        height: majorSize,
        patternUnits: 'userSpaceOnUse'
      }, [
        svgEl('path', {
          d: `M ${gridSize} 0 L ${gridSize} ${majorSize} M ${gridSize * 2} 0 L ${gridSize * 2} ${majorSize} M ${gridSize * 3} 0 L ${gridSize * 3} ${majorSize} M ${gridSize * 4} 0 L ${gridSize * 4} ${majorSize} M 0 ${gridSize} L ${majorSize} ${gridSize} M 0 ${gridSize * 2} L ${majorSize} ${gridSize * 2} M 0 ${gridSize * 3} L ${majorSize} ${gridSize * 3} M 0 ${gridSize * 4} L ${majorSize} ${gridSize * 4}`,
          class: 'grid-line-minor'
        }),
        svgEl('path', {
          d: `M ${majorSize} 0 L 0 0 0 ${majorSize}`,
          class: 'grid-line-major'
        })
      ]),

      // Signal HIGH glow filter
      svgEl('filter', {
        id: 'glow-high',
        x: '-40%',
        y: '-40%',
        width: '180%',
        height: '180%'
      }, [
        svgEl('feGaussianBlur', { stdDeviation: '3.2', result: 'blur' }),
        svgEl('feMerge', {}, [
          svgEl('feMergeNode', { in: 'blur' }),
          svgEl('feMergeNode', { in: 'SourceGraphic' })
        ])
      ]),

      // LED soft radial gradient (ON)
      svgEl('radialGradient', { id: 'led-on-grad', cx: '35%', cy: '35%', r: '65%' }, [
        svgEl('stop', { offset: '0%', 'stop-color': '#bbf7d0' }),
        svgEl('stop', { offset: '45%', 'stop-color': '#22c55e' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#059669' })
      ]),

      // LED soft radial gradient (OFF)
      svgEl('radialGradient', { id: 'led-off-grad', cx: '35%', cy: '35%', r: '65%' }, [
        svgEl('stop', { offset: '0%', 'stop-color': '#475569' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#1e293b' })
      ]),

      // Selected halo glow
      svgEl('filter', { id: 'glow-select', x: '-30%', y: '-30%', width: '160%', height: '160%' }, [
        svgEl('feDropShadow', {
          dx: '0',
          dy: '0',
          stdDeviation: '3',
          'flood-color': '#38bdf8',
          'flood-opacity': '0.85'
        })
      ])
    ]);

    return defs;
  }

  LogicLab.svg.defs = {
    buildDefs
  };
})(typeof window !== 'undefined' ? window : globalThis);
