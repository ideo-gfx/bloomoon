/* Colour themes for the parallax version. This branch uses DEFAULT; ?theme=mist|aqua|sand|dusk|lilac|night previews another. */
(function () {
  var W = [255, 255, 255];
  function light(o) {
    var base = { tone: 'light', star: 0, glow: 0.55, win: 0.06, glass0: W, glass1: W, tube0: W, tube1: W, bg1: [[250, 252, 253], W], gr: [34, 150, 84], good1: [34, 150, 84], carbonBed: [40, 48, 66], granule: [70, 80, 104] };
    for (var k in o) base[k] = o[k];
    return base;
  }
  var THEMES = {
    mist: light({ bg0: [[240, 244, 248], [249, 251, 253]], ink0: [26, 40, 60], ink1: [26, 40, 60], cy: [36, 124, 158], acc1: [36, 124, 158], bl: [96, 148, 196], vi: [140, 152, 206],
      far: [226, 232, 240], mid: [212, 221, 232], bldg: [252, 253, 254], parapet: [234, 239, 245], heat: [240, 244, 248], box: [243, 246, 250], tank: [[228, 235, 243], [246, 249, 252], [218, 227, 237]], tankTop: [250, 252, 253], moon: [[255, 255, 255], [240, 246, 251], [200, 218, 236]] }),
    aqua: light({ bg0: [[224, 243, 245], [240, 250, 251]], bg1: [[246, 252, 253], W], ink0: [14, 50, 60], ink1: [14, 50, 60], cy: [12, 136, 150], acc1: [12, 136, 150], bl: [70, 160, 190], vi: [110, 170, 200],
      far: [203, 232, 236], mid: [181, 220, 226], bldg: [250, 254, 254], parapet: [222, 240, 243], heat: [232, 246, 248], box: [236, 248, 249], tank: [[206, 233, 237], [236, 248, 250], [192, 225, 230]], tankTop: [242, 251, 252], moon: [[255, 255, 255], [236, 250, 251], [170, 220, 228]] }),
    sand: light({ bg0: [[245, 240, 231], [250, 247, 241]], bg1: [[244, 250, 252], W], ink0: [52, 44, 36], ink1: [20, 44, 56], cy: [22, 128, 140], acc1: [22, 128, 140], bl: [120, 160, 180], vi: [180, 150, 120],
      far: [234, 226, 213], mid: [223, 213, 198], bldg: [253, 251, 247], parapet: [240, 233, 222], heat: [246, 241, 232], box: [247, 243, 236], tank: [[236, 228, 215], [250, 246, 239], [226, 216, 201]], tankTop: [252, 249, 244], moon: [[255, 253, 248], [252, 244, 228], [232, 208, 170]] }),
    dusk: { bg0: [[38, 52, 80], [52, 70, 104]], ink0: [226, 236, 248], glass0: [48, 64, 96], tube0: [40, 54, 84], glow: 0.7,
      far: [50, 66, 98], mid: [44, 58, 88], bldg: [56, 74, 108], parapet: [66, 86, 124], heat: [72, 94, 134], box: [60, 80, 116], tank: [[70, 92, 132], [84, 108, 152], [62, 82, 120]], tankTop: [92, 118, 164],
      carbonBed: [24, 34, 54], granule: [84, 98, 128] },
    lilac: light({ bg0: [[238, 236, 250], [247, 246, 253]], bg1: [[250, 250, 254], W], ink0: [38, 34, 72], ink1: [38, 34, 72], cy: [92, 84, 214], acc1: [92, 84, 214], bl: [124, 134, 232], vi: [156, 124, 232],
      far: [224, 221, 245], mid: [211, 207, 239], bldg: [253, 252, 255], parapet: [234, 232, 248], heat: [240, 238, 251], box: [243, 241, 252], tank: [[226, 223, 246], [245, 244, 253], [215, 211, 241]], tankTop: [250, 249, 255], moon: [[255, 255, 255], [242, 240, 253], [200, 194, 240]] })
  };
  var DEFAULT = 'dusk';
  var m = /[?&]theme=([a-z]+)/.exec(location.search), name = m && (THEMES[m[1]] || m[1] === 'night') ? m[1] : DEFAULT;
  if (!THEMES[name]) return;
  window.BLOOMOON_THEME = THEMES[name];
  document.documentElement.setAttribute('data-theme', name);
  if (THEMES[name].tone === 'light') document.documentElement.setAttribute('data-light', '');
})();
