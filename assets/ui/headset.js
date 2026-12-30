// Indexed 3B STL meshes and matching Blender renders run entirely offline.
(() => {
  const viewer = document.querySelector(".viewer");
  const canvas = viewer.querySelector("#headset");
  const reset = viewer.querySelector(".reset-view");
  const tip = viewer.querySelector(".rotate-tip");
  const assembly = viewer.querySelector(".assembly");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const radians = Math.PI / 180;
  const initial = { yaw: 46, pitch: 24 };

  // Positions are in millimeters in the case's CAD coordinates. In the
  // displayed axes, +Z is up and the eye plate faces -Y. The final vector
  // is the travel from the assembled position to the exploded position.
  // File, finish, origin, rotation (degrees XYZ), mirror X, travel, optional scale.
  // The renderer and the Blender scene share source/headset-parts.json.
  const parts = headsetParts;
  const colors = {
    coal: [.32,.355,.397], silver: [.823,.812,.793],
    black: [.189,.205,.242], orange: [1,.36,.163]
  };

  function transform([rx,ry,rz], side, cad=true) {
    const [a,b,c] = [rx,ry,rz].map(v => v*radians);
    const [sx,sy,sz] = [a,b,c].map(Math.sin);
    const [cx,cy,cz] = [a,b,c].map(Math.cos);
    return (x,y,z) => {
      const v = y*cx - z*sx, w = y*sx + z*cx;
      const u = x*cy + w*sy;
      const flip = cad ? -1 : 1;
      return [side*(u*cz - v*sz), flip*(u*sz + v*cz), flip*(w*cy - x*sy)];
    };
  }

  function decode(data) {
    const raw = atob(data);
    const bytes = new Uint8Array(raw.length);
    for (let i=0; i<raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes.buffer;
  }

  function readSTL(name,scale=1) {
    const [values,triangles] = headsetMeshes[name];
    const vectors = new Float32Array(decode(values));
    const ids = new Uint16Array(decode(triangles));
    const vec = i => vectors.subarray(i*3, i*3+3);
    const faces = [], shared = new Map();
    for (let i=0; i<ids.length; i+=4) {
      const n = vec(ids[i]);
      for (let j=1; j<=3; j++) {
        const key = ids[i+j];
        if (!shared.has(key)) shared.set(key, []);
        const neighbors = shared.get(key);
        neighbors.push(n);
        faces.push({key, n, neighbors});
      }
    }
    // Share normals only across shallow angles to retain the machined edges.
    return faces.map(({key,n,neighbors}) => {
      let x=0, y=0, z=0;
      for (const m of neighbors) {
        if (m[0]*n[0]+m[1]*n[1]+m[2]*n[2] > .88) {
          x+=m[0]; y+=m[1]; z+=m[2];
        }
      }
      const d = Math.hypot(x,y,z) || 1;
      const point = vec(key);
      return {key, point:scale===1 ? point : point.map(v => v*scale), normal:[x/d,y/d,z/d]};
    });
  }

  const catalog = [
    ["facetracker_body", "Face tracker", "Face tracker housing", "The housing pivots below the headset. Its front opening faces the wearer’s mouth, with four smaller openings around it."],
    ["facetracker_battery_drawer", "Battery drawer", "Face tracker battery drawer", "The drawer slides into the back of the face tracker. Its orange end plate closes the housing."],
    ["facePlate", "Face plate", "Face plate", "The contoured plate sits between the headset and the wearer’s face. The opening gives both eyes a clear view of the lenses."],
    ["esp", "ESP32-S3", "ESP32-S3 boards", "Each eye camera connects to its own board. The two boards sit on opposite sides of the display driver."],
    ["imu", "IMU", "Inertial measurement unit", "The IMU senses acceleration and rotation. Its purple board sits above one of the camera controllers."],
    ["micro", "Pro Micro", "Arduino Pro Micro", "A USB microcontroller for the headset, mounted across from the IMU with its connector at the top edge."],
    ["camera", "Eye cameras", "Eye-tracking cameras", "One camera looks inward through each angled opening at the lower outside edge of the lens retainer."],
    ["led", "IR LEDs", "Infrared LEDs", "Four LEDs around each lens illuminate the eye with infrared light for the tracking camera."],
    ["lens", "Lenses", "Fresnel lenses", "A lens behind each orange retaining ring focuses the image from the corresponding display."],
    ["lcd", "LCD panels", "LCD panels", "The headset has a separate panel for each eye. Each screen sits behind its black optical housing."],
    ["driver", "LCD driver", "Display driver board", "The center board carries the video input and connects to both LCD panels."]
  ];
  const kindID = name => catalog.findIndex(entry => entry[0] === name) + 1;
  const inspector = document.querySelector("#inspector");
  const partsButton = viewer.querySelector(".parts-button");
  const partList = document.querySelector("#part-list");
  const preview = document.querySelector("#part-preview");
  const single = inspector.querySelector("#single");
  const locate = inspector.querySelector("#location");
  const home = canvas.parentElement;
  const palette = Object.values(headsetHardware.palette).map(([hex,finish]) =>
    [...hex.match(/../g).map(byte => parseInt(byte,16)/255),finish]
  );

  // Each hardware vertex stores XYZ, a signed 8-bit normal and a color index.
  function readHardware(name) {
    const [points,faces] = headsetHardware.models[name];
    const bytes = new DataView(decode(points));
    const triangles = new Uint16Array(decode(faces));
    const pointsByID = [];
    for (let i=0; i<bytes.byteLength; i+=16) {
      pointsByID.push({
        key:i, point:[0,4,8].map(k => bytes.getFloat32(i+k,true)),
        normal:[12,13,14].map(k => bytes.getInt8(i+k)/127),
        material:palette[bytes.getUint8(i+15)]
      });
    }
    return Array.from(triangles,index => pointsByID[index]);
  }

  const vertex = `#version 300 es
    in vec3 point, normal, travel, color;
    in vec2 info;
    uniform mat3 camera;
    uniform vec3 frame;
    uniform float aspect, spread;
    out vec3 N, base, pos;
    flat out vec2 meta;
    void main() {
      vec3 p = camera * (point + travel * spread);
      vec2 xy = (p.xy - frame.xy) * vec2(2.,2.*aspect) / frame.z;
      gl_Position = vec4(xy, -p.z/450., 1.);
      N = camera * normal;
      pos = vec3(xy,p.z/160.);
      base = color;
      meta = info;
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec3 N, base, pos;
    flat in vec2 meta;
    uniform int mode;
    out vec4 pixel;
    void main() {
      if (mode == 1) {pixel=vec4(meta.y/255.,step(.5,meta.y),0.,1.);return;}
      vec3 n = normalize(N);
      vec3 key = normalize(vec3(-.42, .77, .53));
      vec3 rim = normalize(vec3(.62, .64, -.33));
      float light = .51 + .52*max(0., dot(n,key)) + .34*max(0.,dot(n,rim));
      light += .18 * max(0.,n.z) + .05 * pos.y + .065*pos.z;
      float edge = pow(max(0.,1. - abs(n.z)), 4.);
      vec3 h = normalize(key + vec3(.3*pos.xy, 1.));
      float shine = pow(max(0., dot(n,h)), 28.);
      vec3 col = base * light * 1.14 + .13 * shine + edge * .22;
      int finish = int(meta.x);
      if (finish == 1) col += .3*shine + .17*edge;
      if (finish == 2 || finish == 3) {
        vec3 r = reflect(vec3(0.,0.,-1.), n);
        float sky = smoothstep(-.6,.9,r.y+.3*pos.y);
        float band = 1.-smoothstep(.035,.16,abs(r.y + r.x*.25 - .54 + .28*pos.y));
        col = base * (.53+.78*sky) + vec3(.18,.34,.45)*edge;
        col += vec3(.58,.73,.9)*(band*.66+.85*shine);
        if(finish==3) col+=vec3(.05,.10,.15)*smoothstep(-.4,.6,pos.y+.4*pos.x);
      }
      if (finish == 4) col = mix(vec3(.48,.38,.95),vec3(.99,.97,1.),.74*abs(n.z)+shine);
      if (mode == 2) col = vec3(.27,.30,.36) + .32*(light-.5) + .10*edge;
      if (mode == 3) col = mix(vec3(1.,.39,.14)*(.52+.59*light),col,.15);
      pixel=vec4(col,1.);
    }`;

  function renderer(gl, meshes) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);

    const hardware = new Map(Object.keys(headsetHardware.models).map(name => [name,readHardware(name)]));
    const count = parts.reduce((n,[name]) => n+meshes.get(name).length,0)
      + headsetHardware.instances.reduce((n,[name]) => n+hardware.get(name).length,0);
    const vertices = new Float32Array(count*14);
    let offsetFloats = 0;
    const groups = [];
    function append(name,mesh,rotate,offset,travel,material,id) {
      const first = offsetFloats/14;
      const unique = new Map();
      for (const item of mesh) {
        if (!unique.has(item.key)) {
          const rotated = rotate(...item.point);
          unique.set(item.key,rotated.map((v,i) => v+offset[i]));
        }
        vertices.set(unique.get(item.key),offsetFloats);
        vertices.set(rotate(...item.normal),offsetFloats+3);
        vertices.set(travel,offsetFloats+6);
        vertices.set(item.material || material,offsetFloats+9);
        vertices[offsetFloats+13] = id;
        offsetFloats += 14;
      }
      groups.push({name,first,count:mesh.length,points:Array.from(unique.values()),travel});
    }
    for (const [file,finish,[dx,dy,dz],rotation,side,travel] of parts) {
      append(file,meshes.get(file),transform(rotation,side),[side*dx,-dy,-dz],travel,[...colors[finish],0],kindID(file));
    }
    for (const [name,center,travel,rotation] of headsetHardware.instances) {
      append(name,hardware.get(name),transform(rotation,1,false),center,travel,null,kindID(name));
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    ["point","normal","travel","color","info"].forEach((name,i) => {
      const loc = gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,i===4 ? 2 : 3,gl.FLOAT,false,56,12*i);
    });
    const uniform = name => gl.getUniformLocation(program,name);
    const camera = uniform("camera"), frame = uniform("frame"), spread = uniform("spread");
    const aspect = uniform("aspect"), mode = uniform("mode");

    // All modes share the same geometry. Close-ups isolate a single example.
    return (yaw,pitch,t,selection,inPlace,pick) => {
      const a = yaw*radians, e = pitch*radians;
      const s = Math.sin(a), c = Math.cos(a), u = Math.sin(e), v = Math.cos(e);
      const matching = selection ? groups.filter(p => p.name===selection) : [];
      const isolated = selection && !inPlace;
      let l=Infinity, b=Infinity, r=-Infinity, top=-Infinity;
      for (const {points, travel:[dx,dy,dz]} of isolated ? [matching[0]] : groups) {
        for (const p of points) {
          const x=p[0]+dx*t, y=p[1]+dy*t, z=p[2]+dz*t;
          const x2=c*x+s*y, y2=u*(c*y-s*x)+v*z;
          l=Math.min(l,x2); r=Math.max(r,x2);
          b=Math.min(b,y2); top=Math.max(top,y2);
        }
      }
      const ratio = canvas.width/canvas.height;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(camera,false,[c,-s*u,s*v, s,c*u,-c*v, 0,v,u]);
      gl.uniform3f(frame,(l+r)/2,(b+top)/2,Math.max((r-l)/(isolated ? .76 : .90),ratio*(top-b)/.84));
      gl.uniform1f(spread,t);
      gl.uniform1f(aspect,ratio);
      gl.uniform1i(mode,pick ? 1 : inPlace ? 2 : 0);
      if (isolated) gl.drawArrays(gl.TRIANGLES,matching[0].first,matching[0].count);
      else gl.drawArrays(gl.TRIANGLES,0,count);

      if (inPlace) {
        // Render selected instances over the muted housing, including hidden boards.
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniform1i(mode,3);
        for (const item of matching) gl.drawArrays(gl.TRIANGLES,item.first,item.count);
      }
      if (pick) {
        const pixel = new Uint8Array(4);
        gl.readPixels(pick[0],pick[1],1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        // Discard partially covered edge pixels where antialiasing blends IDs.
        return pixel[1] === 255 ? pixel[0] : 0;
      }
    };
  }

  function start() {
    const gl = canvas.getContext("webgl2",{antialias:true, alpha:true});
    if (!gl) return;
    function makeRenderer() {
      const meshes = new Map();
      for (const part of parts) {
        if (!meshes.has(part[0])) meshes.set(part[0],readSTL(part[0],part[6]));
      }
      return renderer(gl,meshes);
    }
    let draw = makeRenderer();
    let {yaw,pitch} = initial;
    const target = () => viewer.classList.contains("assembled") ? 0 : 1;
    let spread = target(), animation = 0, drag = null;
    let selection = null, inPlace = false, savedView;
    canvas.hidden = partsButton.hidden = false;
    canvas.tabIndex = 0;
    function update() {
      if (selection) {
        draw(yaw,pitch,inPlace ? .88 : 0,selection,inPlace);
        return;
      }
      const moved = yaw !== initial.yaw || pitch !== initial.pitch;
      draw(yaw,pitch,spread);
      viewer.classList.toggle("live", moved || spread !== target());
      viewer.classList.toggle("rotated",moved);
      reset.hidden = !moved;
      tip.hidden = moved;
    }
    function resize() {
      const ratio = Math.min(devicePixelRatio || 1,2);
      canvas.width = Math.max(1,Math.round(canvas.clientWidth*ratio));
      canvas.height = Math.max(1,Math.round(canvas.clientHeight*ratio));
      update();
    }
    new ResizeObserver(resize).observe(canvas);

    function restoreAngle() {
      if (!selection || inPlace) ({yaw,pitch} = initial);
      else {
        const reverse = ["imu","esp","micro","driver"].includes(selection);
        yaw = reverse ? 154 : selection === "camera" ? -15 : selection.startsWith("facetracker") ? 39 : 29;
        pitch = selection === "camera" ? 35 : selection.startsWith("facetracker") ? 30 : 17;
      }
    }
    function choose(name) {
      selection = name;
      const [,label,title,description] = catalog.find(item => item[0] === name);
      for (const button of partList.children) button.setAttribute("aria-pressed",String(button.dataset.part===name));
      inspector.querySelector("h3").textContent = title;
      inspector.querySelector(".part-text p").textContent = description;
      canvas.setAttribute("aria-label","Rotate " + label);
      restoreAngle();
      update();
    }
    function showMode(location) {
      inPlace = location;
      locate.setAttribute("aria-pressed",String(inPlace));
      single.setAttribute("aria-pressed",String(!inPlace));
      restoreAngle();
      update();
    }
    function inspect(name) {
      cancelAnimationFrame(animation);
      spread = target();
      savedView = {yaw,pitch};
      viewer.classList.remove("live");
      preview.append(canvas);
      inspector.showModal();
      inPlace = false;
      locate.setAttribute("aria-pressed","false");
      single.setAttribute("aria-pressed","true");
      choose(name);
      resize();
    }
    for (const [name,label] of catalog) {
      const button = document.createElement("button");
      const qty = parts.concat(headsetHardware.instances).filter(p => p[0] === name).length;
      button.dataset.part = name;
      button.innerHTML = label + "<span>×" + qty + "</span>";
      button.addEventListener("click",() => choose(name));
      partList.append(button);
    }
    single.addEventListener("click",() => showMode(false));
    locate.addEventListener("click",() => showMode(true));
    partsButton.addEventListener("click",() => inspect(catalog[0][0]));
    inspector.querySelector(".close").addEventListener("click",() => inspector.close());
    inspector.addEventListener("click",event => {
      if (event.target === inspector) {
        const b=inspector.getBoundingClientRect();
        if (event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom) inspector.close();
      }
    });
    inspector.addEventListener("close",() => {
      selection = null;
      inPlace = false;
      ({yaw,pitch}=savedView);
      home.insertBefore(canvas,viewer.querySelector(".callout"));
      canvas.setAttribute("aria-label","Rotate 3B headset");
      if (!gl.isContextLost()) resize();
    });
    assembly.addEventListener("click", () => {
      cancelAnimationFrame(animation);
      const from = spread, to = target(), startTime = performance.now();
      function animate(now) {
        const t = reducedMotion.matches ? 1 : Math.max(0,Math.min(1,(now-startTime)/850));
        spread = t===1 ? to : from + (to-from)*t*t*(3-2*t);
        update();
        if (t<1) animation = requestAnimationFrame(animate);
      }
      animate(startTime);
    });
    function rotate(x,y) {
      yaw += x;
      pitch = Math.max(-75, Math.min(75, pitch+y));
      update();
    }
    function restore() {
      restoreAngle();
      update();
      canvas.focus({preventScroll:true});
    }
    reset.addEventListener("click",restore);
    inspector.querySelector("#part-reset").addEventListener("click",restore);
    // The part preview is rotation-only. Prevent a fast swipe from starting
    // a native fling that consumes the next tap on a dialog control.
    preview.addEventListener("touchstart",event => {
      if (event.cancelable) event.preventDefault();
    },{passive:false});
    canvas.addEventListener("pointerdown",event => {
      if (event.button || !event.isPrimary) return;
      canvas.setPointerCapture(event.pointerId);
      drag = {event,rotating:false};
    });
    canvas.addEventListener("pointermove",event => {
      if (!drag || event.pointerId !== drag.event.pointerId) return;
      const dx = event.clientX-drag.event.clientX, dy = event.clientY-drag.event.clientY;
      if (!drag.rotating && Math.hypot(dx,dy)<4) return;
      const speed = 220/canvas.clientWidth;
      rotate(dx*speed,dy*speed);
      drag = {event,rotating:true};
    });
    canvas.addEventListener("pointerup", event => {
      if (!drag || event.pointerId!==drag.event.pointerId || drag.rotating || selection) return;
      drag = null;
      const rect = canvas.getBoundingClientRect();
      const x = Math.floor((event.clientX-rect.left)*canvas.width/rect.width);
      const y = Math.floor((rect.bottom-event.clientY)*canvas.height/rect.height);
      const id = draw(yaw,pitch,spread,null,false,[x,y]);
      update();
      if (catalog[id-1]) inspect(catalog[id-1][0]);
    });
    canvas.addEventListener("lostpointercapture",() => {drag = null;});
    canvas.addEventListener("keydown",event => {
      const step = {ArrowLeft:[-12,0], ArrowRight:[12,0], ArrowUp:[0,8], ArrowDown:[0,-8]}[event.key];
      if (step) rotate(...step);
      else if (event.key === "Home") restore();
      else return;
      event.preventDefault();
    });
    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      cancelAnimationFrame(animation);
      if (inspector.open) inspector.close();
      viewer.classList.remove("live","rotated");
      reset.hidden = tip.hidden = canvas.hidden = partsButton.hidden = true;
    });
    canvas.addEventListener("webglcontextrestored",() => {
      draw = makeRenderer();
      canvas.hidden = partsButton.hidden = false;
      spread = target();
      resize();
    });
  }
  try { start(); }
  catch (error) { console.warn("Using CAD renders.", error); }
})();

