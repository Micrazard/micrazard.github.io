// Проверка блока скачивания
const dlContainer = document.getElementById('downloads');
if (dlContainer.children.length === 0) {
    dlContainer.innerHTML = '<b>UNDER CONSTRUCTION!!!!</b>';
}

// Звук 700 Hz
let audioCtx = null;
let oscillator = null;
let isPlaying = false;

function toggleBeep() {
    if (isPlaying) {
        oscillator.stop();
        oscillator.disconnect();
        isPlaying = false;
        return;
    }
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(700, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    oscillator.connect(gain);
    gain.connect(audioCtx.destination);
    oscillator.start();
    isPlaying = true;
}

document.body.addEventListener('click', (e) => {
    if (e.target.id === 'soundBtn') {
        toggleBeep();
    } else if (!isPlaying) {
        toggleBeep();
    }
});

// WebGL 3D
const canvas = document.getElementById('glcanvas');
const gl = canvas.getContext('webgl');

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
}
window.addEventListener('resize', resize);
resize();

const vs = `
    attribute vec3 aPos;
    attribute vec3 aCol;
    uniform mat4 uProj;
    uniform mat4 uModel;
    varying vec3 vCol;
    void main() {
        gl_Position = uProj * uModel * vec4(aPos, 1.0);
        vCol = aCol;
    }
`;

const fs = `
    precision mediump float;
    varying vec3 vCol;
    void main() {
        gl_FragColor = vec4(vCol, 1.0);
    }
`;

function createShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
}

const prog = gl.createProgram();
gl.attachShader(prog, createShader(gl.VERTEX_SHADER, vs));
gl.attachShader(prog, createShader(gl.FRAGMENT_SHADER, fs));
gl.linkProgram(prog);
gl.useProgram(prog);

function makeMesh(type) {
    const v = [];
    const c = [];
    const tri = (p1, p2, p3, col) => {
        v.push(...p1, ...p2, ...p3);
        c.push(...col, ...col, ...col);
    };
    const rnd = () => [Math.random(), Math.random(), Math.random()];

    if (type === 0) {
        const p = [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]];
        const f = [[0,1,2,3],[1,5,6,2],[5,4,7,6],[4,0,3,7],[3,2,6,7],[4,5,1,0]];
        f.forEach(q => {
            const col = rnd();
            tri(p[q[0]], p[q[1]], p[q[2]], col);
            tri(p[q[0]], p[q[2]], p[q[3]], col);
        });
    } else if (type === 1) {
        const p = [[0,1.3,0],[-1,-1,1],[1,-1,1],[0,-1,-1.2]];
        tri(p[0], p[1], p[2], rnd());
        tri(p[0], p[2], p[3], rnd());
        tri(p[0], p[3], p[1], rnd());
        tri(p[1], p[3], p[2], rnd());
    } else {
        const p = [[0,1.4,0],[0,-1.4,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
        [[0,4,2],[0,2,5],[0,5,3],[0,3,4],[1,2,4],[1,5,2],[1,3,5],[1,4,3]].forEach(q => {
            tri(p[q[0]], p[q[1]], p[q[2]], rnd());
        });
    }

    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);

    const cb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(c), gl.STATIC_DRAW);

    return { vb, cb, count: v.length / 3 };
}

const meshes = [makeMesh(0), makeMesh(1), makeMesh(2)];
const items = [];

for (let i = 0; i < 90; i++) {
    items.push({
        mesh: meshes[i % meshes.length],
        x: (Math.random() - 0.5) * 35,
        y: (Math.random() - 0.5) * 25,
        z: -8 - Math.random() * 45,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        rz: Math.random() * 6,
        vx: (Math.random() - 0.5) * 0.09,
        vy: (Math.random() - 0.5) * 0.09,
        vz: (Math.random() - 0.5) * 0.09,
        vrx: (Math.random() - 0.5) * 0.05,
        vry: (Math.random() - 0.5) * 0.05,
        s: 0.4 + Math.random() * 1.1
    });
}

const uProj = gl.getUniformLocation(prog, 'uProj');
const uModel = gl.getUniformLocation(prog, 'uModel');
const aPos = gl.getAttribLocation(prog, 'aPos');
const aCol = gl.getAttribLocation(prog, 'aCol');

gl.enable(gl.DEPTH_TEST);

function loop() {
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const aspect = canvas.width / canvas.height;
    const f = 1.0 / Math.tan(Math.PI / 6);
    const nf = 1 / (0.1 - 100);
    const proj = new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (100.1) * nf, -1,
        0, 0, (20) * nf, 0
    ]);
    gl.uniformMatrix4fv(uProj, false, proj);

    items.forEach(o => {
        o.x += o.vx; o.y += o.vy; o.z += o.vz;
        o.rx += o.vrx; o.ry += o.vry;

        if (o.x > 22 || o.x < -22) o.vx *= -1;
        if (o.y > 15 || o.y < -15) o.vy *= -1;
        if (o.z > -5 || o.z < -55) o.vz *= -1;

        const cx = Math.cos(o.rx), sx = Math.sin(o.rx);
        const cy = Math.cos(o.ry), sy = Math.sin(o.ry);
        const cz = Math.cos(o.rz), sz = Math.sin(o.rz);
        const s = o.s;

        const model = new Float32Array([
            s * (cy * cz), s * (cy * sz), s * (-sy), 0,
            s * (sx * sy * cz - cx * sz), s * (sx * sy * sz + cx * cz), s * (sx * cy), 0,
            s * (cx * sy * cz + sx * sz), s * (cx * sy * sz - sx * cz), s * (cx * cy), 0,
            o.x, o.y, o.z, 1
        ]);
        gl.uniformMatrix4fv(uModel, false, model);

        gl.bindBuffer(gl.ARRAY_BUFFER, o.mesh.vb);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(aPos);

        gl.bindBuffer(gl.ARRAY_BUFFER, o.mesh.cb);
        gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(aCol);

        gl.drawArrays(gl.TRIANGLES, 0, o.mesh.count);
    });

    requestAnimationFrame(loop);
}

loop();