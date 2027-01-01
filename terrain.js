// A 3D map of the Upper Beas basin, drawn with WebGL (no library).
// images/beas-heights.png holds the elevation model: red and green are height, blue is the rivers.
(() => {
  const box = document.querySelector("[data-terrain]");
  if (!box) return;

  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  // Middle height (m) and area (km²) of the nine elevation zones.
  const MIDDLE = [1120, 1750, 2400, 3000, 3600, 4200, 4800, 5400, 6125];
  const AREA = [192, 702, 831, 802, 649, 774, 793, 347, 18];
  // Average snow cover (%) in each zone, 2014 to 2020, read from the nine-zone chart on the snowmelt page.
  const SNOW = [
    [2, 13, 44, 71, 91, 98, 97, 94, 86], [1, 10, 39, 73, 94, 98, 97, 93, 87], [0, 2, 22, 68, 94, 97, 96, 95, 86],
    [0, 1, 5, 40, 89, 98, 98, 96, 89], [0, 0, 2, 14, 66, 95, 99, 98, 91], [0, 1, 2, 5, 30, 78, 97, 98, 91],
    [0, 2, 5, 9, 15, 45, 82, 97, 91], [0, 2, 7, 13, 18, 27, 65, 92, 89], [0, 1, 4, 7, 6, 11, 59, 93, 91],
    [0, 1, 3, 4, 9, 38, 79, 93, 91], [1, 2, 4, 15, 40, 68, 90, 97, 91], [7, 12, 22, 45, 70, 87, 94, 96, 90],
  ];
  const KM = 0.1812; // width of one pixel of the height map
  const RISE = 2.3; // heights are drawn 2.3 times taller than life
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl || !gl.getExtension("OES_element_index_uint")) return; // the still picture stays

  const source = new Image();
  source.onload = () => start(source);
  source.src = box.dataset.terrain;

  function start(image) {
    const W = image.naturalWidth, H = image.naturalHeight, N = W * H;
    const reader = document.createElement("canvas");
    reader.width = W; reader.height = H;
    const context = reader.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, W, H).data;

    // Height in km above sea level; 0 means outside the basin.
    const height = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const v = pixels[i * 4] * 256 + pixels[i * 4 + 1];
      height[i] = v ? 0.84 + ((v - 400) / 65000) * 5.708 : 0;
    }

    // One texture with the slope direction, the rivers and the height.
    const surface = new Uint8Array(N * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, h = height[i];
      const at = (a, b) => height[Math.min(H - 1, Math.max(0, b)) * W + Math.min(W - 1, Math.max(0, a))] || h;
      const dx = ((at(x - 1, y) - at(x + 1, y)) / (2 * KM)) * RISE, dy = ((at(x, y - 1) - at(x, y + 1)) / (2 * KM)) * RISE;
      const length = Math.hypot(dx, dy, 1);
      surface[i * 4] = (dx / length) * 127 + 128;
      surface[i * 4 + 1] = (dy / length) * 127 + 128;
      surface[i * 4 + 2] = pixels[i * 4 + 2];
      surface[i * 4 + 3] = h ? ((h - 0.84) / 5.708) * 255 : 0;
    }

    // The mesh: one point for every second pixel, with walls down to a flat base.
    const S = 2, C = Math.floor((W - 1) / S) + 1, R = Math.floor((H - 1) / S) + 1;
    const points = new Float32Array(C * R * 3);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      points.set([c * S, r * S, height[r * S * W + c * S] || -1], (r * C + c) * 3);
    }
    const inside = (k) => points[k * 3 + 2] > 0;
    const index = [];
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) {
      const k = r * C + c;
      if (inside(k) || inside(k + 1) || inside(k + C) || inside(k + C + 1)) index.push(k, k + C, k + 1, k + 1, k + C, k + C + 1);
    }

    const program = gl.createProgram();
    const add = (type, code) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code); gl.compileShader(shader); gl.attachShader(program, shader);
    };
    add(gl.VERTEX_SHADER, `
      attribute vec3 p; uniform vec2 size; uniform vec4 view; uniform vec2 lens; varying vec2 uv; varying float top;
      void main(){
        uv=(p.xy+.5)/size; top=step(0.,p.z);
        vec3 q=vec3((p.x-size.x*.5)*${KM}, (max(p.z,.1)-2.6)*${RISE}, (p.y-size.y*.5)*${KM});
        q.xz=mat2(view.x,-view.y,view.y,view.x)*q.xz;
        q.yz=mat2(view.z,view.w,-view.w,view.z)*q.yz;
        q.z-=lens.y;
        gl_Position=vec4(3.*q.x/lens.x, 3.*q.y+.09*-q.z, -1.02*q.z-20., -q.z);
      }`);
    add(gl.FRAGMENT_SHADER, `
      precision highp float; uniform sampler2D surface, snow; uniform vec2 size; varying vec2 uv; varying float top;
      float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
      float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
      void main(){
        if(top<.98){ gl_FragColor=vec4(mix(vec3(.055,.15,.25),vec3(.16,.31,.44),top),1.); return; }
        vec4 s=texture2D(surface,uv); vec2 g=(s.rg-.502)*2.; vec3 n=vec3(g,sqrt(max(0.,1.-dot(g,g)))); float h=s.a;
        float light=.5+.78*max(0.,dot(n,normalize(vec3(-.62,-.45,.64))));
        vec3 land=mix(vec3(.25,.47,.38),vec3(.46,.55,.50),smoothstep(.10,.45,h));
        land=mix(land,vec3(.60,.64,.68),smoothstep(.42,.75,h));
        vec2 m=uv*size;
        float patchy=.5+(noise(m*.09)-.5)*.75+(noise(m*.28)-.5)*.45+(noise(m*.7)-.5)*.2+g.y*.28;
        float cover=texture2D(snow,vec2(h,.5)).r;
        float white=smoothstep(patchy-.09,patchy+.09,cover*1.16-.08);
        vec3 colour=mix(land*light, mix(vec3(.58,.73,.88),vec3(1.),smoothstep(.3,1.,light))*min(1.,light+.28), white);
        colour=mix(colour,vec3(.33,.78,1.),smoothstep(.25,.75,s.b));
        gl_FragColor=vec4(colour,1.);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW);
    const place = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, 3, gl.FLOAT, false, 0, 0);

    const uniform = (name) => gl.getUniformLocation(program, name);
    const texture = (unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
      for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    };
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    texture(0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, surface);
    texture(1);
    gl.uniform1i(uniform("surface"), 0);
    gl.uniform1i(uniform("snow"), 1);
    gl.uniform2f(uniform("size"), W, H);
    const viewAt = uniform("view"), lensAt = uniform("lens");
    gl.enable(gl.DEPTH_TEST);

    // ---- Page elements ----
    const stage = box.querySelector(".terrain-stage");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", stage.querySelector("img").alt);
    stage.querySelector("img").replaceWith(canvas);
    const dam = document.createElement("span");
    dam.className = "pin"; dam.textContent = "Pandoh Dam";
    stage.append(dam);
    const controls = box.querySelector(".terrain-controls");
    controls.hidden = false;
    const slider = controls.querySelector("input"), play = controls.querySelector("button");
    const monthText = controls.querySelector("[data-month]"), snowText = controls.querySelector("[data-snow]");

    let month = Number(slider.value), yaw = -0.42, pitch = 0.72, playing = !still, seen = true, queued = false, last = 0, shown = -1;

    function zones() {
      const a = Math.floor(month) % 12, b = (a + 1) % 12, t = month - Math.floor(month);
      return MIDDLE.map((_, z) => SNOW[a][z] * (1 - t) + SNOW[b][z] * t);
    }

    function setSnow() {
      const cover = zones(), line = new Uint8Array(256);
      for (let i = 0; i < 256; i++) {
        const metres = 840 + (i / 255) * 5708;
        let z = 0;
        while (z < 7 && metres > MIDDLE[z + 1]) z++;
        const t = Math.min(1, Math.max(0, (metres - MIDDLE[z]) / (MIDDLE[z + 1] - MIDDLE[z])));
        line[i] = (cover[z] * (1 - t) + cover[z + 1] * t) * 2.55;
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, line);
      const near = Math.round(month) % 12;
      if (near !== shown) {
        shown = near;
        const share = AREA.reduce((sum, area, z) => sum + area * SNOW[near][z], 0) / AREA.reduce((a, b) => a + b);
        monthText.textContent = MONTHS[near];
        snowText.textContent = "snow on about " + Math.round(share) + "% of the basin";
        slider.setAttribute("aria-valuetext", MONTHS[near] + ", " + snowText.textContent);
      }
      slider.value = month;
    }

    function draw(now) {
      queued = false;
      const passed = Math.min(60, now - last);
      last = now;
      if (playing) { month = (month + passed / 1900) % 12; yaw = -0.42 + 0.22 * Math.sin(now / 9000); }
      const width = stage.clientWidth, tall = stage.clientHeight, sharp = Math.min(2, devicePixelRatio || 1);
      if (canvas.width !== Math.round(width * sharp) || canvas.height !== Math.round(tall * sharp)) {
        canvas.width = Math.round(width * sharp); canvas.height = Math.round(tall * sharp);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      setSnow();
      const aspect = width / tall, away = 3 * Math.max(51 / aspect, 37) + 14;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      gl.uniform4f(viewAt, cy, sy, cp, sp);
      gl.uniform2f(lensAt, aspect, away);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);

      // Keep the label on the basin outlet.
      const x0 = (81 - W / 2) * KM, z0 = (463 - H / 2) * KM, y0 = (1.1 - 2.6) * RISE;
      const x = cy * x0 + sy * z0, z1 = -sy * x0 + cy * z0, y = cp * y0 - sp * z1, z = sp * y0 + cp * z1 - away;
      dam.style.transform = `translate(${((3 * x) / aspect / -z * 0.5 + 0.5) * width}px, ${(0.455 - (3 * y) / -z * 0.5) * tall}px)`;
      if (playing && seen) ask();
    }
    function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

    function setPlaying(on) {
      playing = on;
      play.textContent = on ? "Pause" : "Play";
      play.setAttribute("aria-label", on ? "Pause the year" : "Play the year");
      ask();
    }
    play.addEventListener("click", () => setPlaying(!playing));
    slider.addEventListener("input", () => { month = Number(slider.value); setPlaying(false); });

    let grab = null;
    canvas.addEventListener("pointerdown", (event) => { grab = [event.clientX, event.clientY, yaw, pitch]; canvas.setPointerCapture(event.pointerId); setPlaying(false); });
    canvas.addEventListener("pointermove", (event) => {
      if (!grab) return;
      yaw = grab[2] + (event.clientX - grab[0]) * 0.007;
      if (event.pointerType === "mouse") pitch = Math.min(1.5, Math.max(0.3, grab[3] + (event.clientY - grab[1]) * 0.005));
      ask();
    });
    for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => { grab = null; });
    canvas.addEventListener("webglcontextlost", () => { playing = false; });

    new ResizeObserver(ask).observe(stage);
    new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) ask(); }).observe(stage);
    setPlaying(playing);
  }
})();
