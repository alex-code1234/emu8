'use strict';

// https://d3-28.ru/
// https://phantom.sannata.org/viewtopic.php?f=&t=29568

function Indicator_D3_128(scr) {              //-.0.0.0.0.0.0.0.0.0.0.0.0.-.0.0
    let memo = null, oldflgs = null, empty = true, counter = null, dx, dy;
    const Y = new Array(31), X = new Array(31), chars = '0123456789      ',
          vls = new Array(16), dots = [0xf, 0xf],
          err_m = document.getElementById('d3_ERR_M'),
          err_p = document.getElementById('d3_ERR_P'),
          sig_u = document.getElementById('d3_U'),
          kbd = [],
    updp = (disp, idx, val) => {
        if (disp[idx] === val) return 0;
        disp[idx] = val; return 1;
    },
    upds = (disp, idx, val) => updp(disp, idx, (val === 1) ? '-' : ' '),
    updn = (disp, idx, val) => updp(disp, idx, chars.charAt(val)),
    upd1 = (disp, idx, val) => updp(disp, idx,
            (disp[26] === '-' || (val && val < 0xa)) ? chars.charAt(val) : ' '),
    upd2 = (disp, idx, val) => updp(disp, idx,
            (disp[28] !== ' ') ? chars.charAt(val) : ' '),
    updd = (disp, val, didx) => {
        let res = 0, pos = dots[didx];
        if (pos < 0xf) res += updp(disp, (pos << 1) + 1, ' ');
        if (disp[30] === ' ') {
            pos = val;
            res += updp(disp, 26, ' ') + updp(disp, 28, ' ');
        }
        else pos = 0;
        if (pos < 0xf) res += updp(disp, (pos << 1) + 1, '.');
        dots[didx] = pos;
        return res;
    },
    display = flgs => {
        let adr = memo.S[3] | ((flgs & 0x03) ? 0x1fb0 : 0x1ff0), res = 0,
            v = memo.ram[adr++], ic, vx, vy;
        if (vls[0] !== v) { vls[0] = v; res += upds(X, 0, v & 0xf) + upds(Y, 0, v >> 4); }
        for (let i = 1; i < 13; i++) {
            v = memo.ram[adr++];
            if (vls[i] === v) continue;
            vls[i] = v; res += updn(X, ic = i << 1, v & 0xf) + updn(Y, ic, v >> 4);
        }
        let exp_upd = false;
        for (let i = 13; i < 16; i++) {
            v = memo.ram[adr++];
            if (vls[i] !== v) { vls[i] = v; exp_upd = true; }
        }
        if (exp_upd) {
            v = vls[13]; res += upds(X, ic = 13 << 1, v & 0xf) + upds(Y, ic, v >> 4);
            v = vls[14]; res += upd1(X, ic = 14 << 1, v & 0xf) + upd1(Y, ic, v >> 4);
            v = vls[15]; vx = v & 0xf, vy = v >> 4;
            res += upd2(X, ic = 15 << 1, vx) + upd2(Y, ic, vy) + updd(X, vx, 0) + updd(Y, vy, 1);
        }
        return res;
    },
    lights = flgs => {
        if (flgs & 0x40) err_m.classList.add('sgnon');
        else err_m.classList.remove('sgnon');
        if (flgs & 0x20) err_p.classList.add('sgnon');
        else err_p.classList.remove('sgnon');
        if ((flgs & 0x18) === 0x10) sig_u.classList.add('sgnon');
        else sig_u.classList.remove('sgnon');
    },
    update = () => {
        const flgs = memo.CPU.cpu.getState(); // indic | OM | OP | YPR | Bb | PrP | BLP | PPR
        if ((flgs & 0x78) !== (oldflgs & 0x78)) {    // OM | OP | YPR | Bb
            lights(flgs); oldflgs = flgs;
        }
        if (flgs & 0x18 || (flgs & 0x84) === 0x04) { // indic | YPR | Bb | PrP
            if (!empty) { clear(); empty = true; }
            return;
        }
        if (empty) empty = false;
        let res = display(flgs), empt_dx = false;    // BLP | PPR
        if (res) { dx = X.join(''); dy = Y.join(''); }
        if (flgs & 0x60) {                           // OM | OP
            if (counter === null) counter = 0;
            if (counter < 2) empt_dx = true;
            if (counter === 0 || counter === 2) res++;
            counter++; if (counter > 3) counter = 0;
        }
        else if (counter !== null) { counter = null; res++; }
        if (res) scr.value = dy + '\n' + (empt_dx ? ' ' : dx);
    },
    clear = () => {
        Y.fill(' '); X.fill(' '); vls.fill(0xff);
        scr.value = Y.join('') + '\n' + X.join('');
    };
    scr.readonly = true; scr.rows = '2'; scr.cols = '31';
    clear();
    setInterval(update, 100);
    return {kbd, update, clear, 'setMemo': m => memo = m};
}

class Kbd_D3_128 extends SoftKbd {
    constructor(kbd_elem, con, con_elem, cpu) {
        super(kbd_elem, con, con_elem);
        this.cpu = cpu;
        this.keys = kbd_elem.getElementsByClassName('key');
        this.high4 = 0;
    }
    switchKeyClass(num, val) {
        if (this.keys[num].classList.contains('ivkey')) return null;
        this.keys[num].classList.add('ivkey');
        for (let i = 20; i < 63; i += 14) if (i !== num) this.keys[i].classList.remove('ivkey');
        return this.trgKey(val);
    }
    toggleKeyClass(key) {
        const c = +key.charAt(0),
              num = (c === 8) ? 0 : (c === 4) ? 1 : (c === 2) ? 2 : 3;
        if (!this.keys[num].classList.contains('ivkey')) {
            this.keys[num].classList.add('ivkey');
            this.high4 |= c;
        } else {
            this.keys[num].classList.remove('ivkey');
            this.high4 &= ~c & 0xf;
        }
        return null;
    }
    jumpKey(addr) {
        this.cpu.setJMP(addr);
        return null;
    }
    trgKey(val) {
        this.cpu.setTrgs(val);
        return null;
    }
    translateKey(e, soft) {
        switch (e.key) {
            case '80.': case '40.': case '20.': case '10.': return this.toggleKeyClass(e.key);
            case '00': case '01': case '02': case '03': case '04': case '05': case '06':
            case '07': case '08': case '09': case '10': case '11': case '12': case '13':
            case '14': case '15': return this.high4 << 4 | +e.key;
            case 'Р': return this.switchKeyClass(20, 0x0);
            case 'В': return this.switchKeyClass(34, 0x4);
            case 'ПВ': return this.switchKeyClass(48, 0x6);
            case 'П': return this.switchKeyClass(62, 0x2);
            case 'С': this.cpu.clearLights(); return this.jumpKey(0x000);
            case 'КП': return this.jumpKey(0x001);
            case 'НШ': return this.jumpKey(0x002); case 'Ш': return this.trgKey(0x8);
            case 'НМ': return this.jumpKey(0x008); case 'ПШ': return this.jumpKey(0x00a);
            case 'ИШ': return this.jumpKey(0x00b); case 'ШН': return this.jumpKey(0x009);
            case 'М': return 0x48;        case 'СЛ': return 0x5d;
            case '\u25b7': return 0x47;   case 'S': return 0x5e;
            case 'ОП': return 0x5a;       case '\u221aX': return 0x6c;
            case '10\u02e3': return 0x6d; case 'e\u02e3': return 0x6e;
            case '1/X': return 0x6f;      case 'X\u00b2': return 0x7d;
            case 'lg X': return 0x6a;     case 'ln X': return 0x6b;
            case 'СК': return 0x7f;       case 'ЗН': return 0x7b;
            case 'Е': return 0x7a;        case '\u03c0': return 0x69;
            case '0': case '1': case '2': case '3': case '4':
            case '5': case '6': case '7': case '8': case '9': return 0x70 + (+e.key - +'0');
            case ',': return 0x7c;
            case '\u25c7': return 0x4b;   case '\u21c5': return 0x66;
            case '\u2193': return 0x65;   case '\u2191': return 0x64;
            case '÷': return 0x63;        case '×': return 0x62;
            case '-': return 0x61;        case '+': return 0x60;
            case '÷П': return 0x43;       case '×П': return 0x42;
            case 'П-': return 0x41;       case 'П+': return 0x40;
            case 'ЗЛ': return this.jumpKey(0x003); case '\u21c5П': return 0x46;
            case 'ВП': return 0x45;       case 'ЗП': return 0x44;
            default: return null;
        }
    }
}

function NML() {
    let pos = 0, prevtcks = 0;
    const media = [],
    process = (op, z5, ticks) => {
        const delta = ticks - prevtcks;
        prevtcks = ticks;
//if (ticks < 1000) console.log(op, fmt(z5), delta);
//switch (w8) {
//case 0: break; // OTK HML
//case 1: break; // PER H/B
//case 2: break; // BKL OCB
//case 3: break; // BKL X/EM
//case 4: break; // Yp 3P 0|1
//case 5: break; // OPR R/P
//case 6: break; // OPR CI
//case 7: break; // OPR II
//}
        return null;
    };
    return {process, media, 'position': v => (v === undefined) ? pos : pos = v};
}

class Emulator_D3_128 extends Emulator {
    constructor(cpu, mem) {
        super(cpu, mem, 0);
        this.D_WDT = 3;
        this.D_AMS = 0xfff;
        this.D_DCW = 200;
        this.D_DRW = 310;
    }
    loadHex(text, start, mem) {
        const lines = text.split(/[\r\n]+/);
        let length = 0;
        for (let i = 0, n = lines.length; i < n; i++) {
            let line = lines[i].trim(), idx; // skip comment ;...
            if ((idx = line.indexOf(';')) >= 0) line = line.substr(0, idx).trim();
            if (line.length === 0) continue;
            idx = line.indexOf(':');         // skip line number ...:
            if (idx >= 0) line = line.substr(idx + 1).trim();
            if (line.length === 0) continue;
            const code = [], vls = line.split(' '), count = vls.length;
            if (count === 0) continue;       // skip empty line
            for (let j = 0; j < count; j++) {
                const vl = vls[j].trim().padStart(4, '0');
                code.push(pi(vl.substr(0, 2), false) << 4 | pi(vl.substr(2), false));
            }
            length += this.loadBin(code, start, mem);
            start += count;
        }
        return length;
    }
    disassemble1(a) {
        const res = super.disassemble1(a);
        res[1] = res[1].substring(0, 4) + res[1].substring(10);
        return res;
    }
    printRegs(logger = console.log) {
        const regs = this.CPU.cpuStatus().replaceAll('|', ' ').replaceAll('#', '\n')
                .replace('  0 1 2 3 4 5 6 7   1 2 3 4   2 3 4', '')
                .replaceAll('.', '').replaceAll(';', '');
        logger(`${regs} ${this.D_PRF}${this.disassemble1(this.CPU.cpu.getPC())[1]}`);
    }
    debug_regs(wnd) {
        wnd[0].innerHTML = '';
        const nl = document.createElement('span'),
              s = this.CPU.cpuStatus();
        wnd[0].appendChild(nl);
        nl.innerHTML = s.replaceAll('|', '\n').replaceAll('#', '\n')
                .replaceAll('.', '<b>').replaceAll(';', '</b>');
        wnd[1]();
        wnd[1](this.CPU.cpu.disasmMC().replaceAll('; ', '\n'));
    }
    debug_watch(wnd) {
        wnd[0].innerHTML = '';
        for (let i = 0, n = this.watches.length; i < n; i++) {
            const adr = this.watches[i], val = this.memo.rd(adr);
            wnd[1](`${fmt(adr, 5)}: ${fmt(val)} ${val.toString(2).padStart(8, '0')}`);
        }
    }
}

class Memo_D3_128 {
    constructor(con, tape) {
        this.ram = new Uint8Array(0x20000);
        this.S = [0x18000, 0x1a000, 0x1c000, 0x1e000];
        this.rom = new Array(8192);
        this.rom.fill(0);
        this.CPU = this.kbd = null;
        this.con = con; this.tape = tape;
    }
    rd(a) {
        return this.ram[a];
    }
    wr(a, v) {
        this.ram[a] = v;
    }
    rdROM(a) {
        return this.rom[a];
    }
    rds(a) {
        return this.ram[this.S[a >> 13 & 0x3] | a & 0x1fff];
    }
    wrs(a, x, v) {
        a = this.S[a >> 13 & 0x3] | a & 0x1fff;
        const ov = this.ram[a];
        this.ram[a] = x ? ov & 0xf0 | v : ov & 0x0f | v << 4;
    }
    segs(v) {
        for (let i = 0, sh = 0; i < 4; i++, sh += 4) this.S[i] = (v >> sh & 0xf) << 13;
    }
    input(p) {
        switch (p) {
            case 0x00: return (this.con.kbd.length > 0) ? this.con.kbd.shift() : null;
            default: return 0x00;
        }
    }
    output(p, v) {
    }
    loadROM(dat) {
        const lines = dat.split(/[\r\n]+/);
        let addr = 0, count = 0;
        for (let i = 0, n = lines.length; i < n; i++) {
            let line = lines[i].replaceAll(' ', '').trim();
            if (!line.startsWith('0')) continue;
            if (line.indexOf(':') !== 13) throw new Error('invalid format');
            line = line.substring(14, 58);
            if (line.length !== 44)
                throw new Error(`invalid value: ${line} at line: ${i + 1}`);
            this.rom[addr] = pi('0b' + line.substring(12), false);
            this.rom[addr + 4096] = pi('0b' + line.substring(0, 12), false);
            this.CPU.cpu.decode(addr);
            addr++; count++;
        }
        return count;
    }
}

function Cpu(memo) { // 15ВМ128-018
    let Z0, Z1, Z2, Z3, Z4, Z5, Z6, Z7, A1, A2, A3, A4, M, YK,
        PX1, PX2, PAD, w10, w9, w8, w7, w11, w4, w3, w2, w1,
        OP, P2, Bb, YP2, P4, P3, YP1, OM, SH, BLP, PPR, PDP, TL1, CIM, tau,
        PP, A, YPR, ByB, zbus, indcnt = 0,
        CURRENT, PREV, JMP = null, cycles = 0,
        asm_mode = false,       // assembly or microcode mode
        trace_mode = false;     // trace enabled
    const PRG = new Array(4096),
          trace_buff = [],      // trace buffer
    reset = () => {
        Z0 = Z1 = Z2 = Z3 = Z4 = Z5 = Z6 = Z7 = A1 = A2 = A3 = A4 = YK = PP = zbus = 0b0000;
        OP = P2 = YP2 = P4 = P3 = YP1 = OM = SH = BLP = PPR = PDP = tau = 0b0;
        JMP = null; cycles = 0;
        M = 0b1111;             // all interrupts enabled
        TL1 = 1;                // special key not pressed
        Bb = 1;                 // no input
        CIM = 1;                // no output
        A = 0;                  // Xss0 0000 0000 0000
        setPC(0b000000000100);  // starting address
        YPR = 0x04; ByB = 0x0f; // remote keyboard check
        indcnt = 0;             // indication
    },
    decode = adr => {
        if (adr === undefined)
            [PX1, PX2, PAD, w10, w9, w8, w7, w11, w4, w3, w2, w1] = PRG[CURRENT];
        else {
            let code = memo.rdROM(adr);
            const e44 = code & 0x1;
            PX1 = (code >>= 1) & 0x7; PX2 = (code >>= 3) & 0x7; PAD = (code >>= 3) & 0x1ff;
            PAD |= e44 << 9;
            w10 = (code >>= 9) & 0xf; w9 = (code >>= 4) & 0xf; w8 = (code >>= 4) & 0xf;
            w7 = (code >>= 4) & 0x1;
            const e15 = (code >>= 1) & 0x1;
            w11 = (code >>= 1) & 0x1;
            const e13 = (code >>= 1) & 0x1;
            code = memo.rdROM(adr + 4096);
            w4 = code & 0x7; w3 = (code >>= 3) & 0x7;
            w2 = (code >>= 3) & 0x7; w2 |= e15 << 3;
            w1 = (code >>= 3) & 0x7; w1 |= e13 << 3;
            PRG[adr] = [PX1, PX2, PAD, w10, w9, w8, w7, w11, w4, w3, w2, w1];
        }
    },
    disasmMC = () => {
        let buf = '', nxt = PAD << 2, ops = '+++++&^+';
        if (PX2 < 2) nxt |= PX2 << 1; if (PX1 < 2) nxt |= PX1 << 0;
        let stack = 'jump ' + fmt(nxt, 3);
        if (PX2 >= 2 || PX1 >= 2) {
            stack += '[';
            switch(PX2) {
                case 2: stack += 'Z0<2>'; break; case 3: stack += 'Z0<4>'; break;
                case 4: stack += 'ОП'; break;    case 5: stack += 'P2'; break;
                case 6: stack += 'Вв'; break;    case 7: stack += 'УП2'; break;
            }
            stack += ':';
            switch(PX1) {
                case 2: stack += 'Z0<1>'; break; case 3: stack += 'Z0<3>'; break;
                case 4: stack += 'Σ0'; break;    case 5: stack += 'P4'; break;
                case 6: stack += 'P3'; break;    case 7: stack += 'УП1'; break;
            }
            stack += ']';
        }
        let a, b, op;
        switch (w1) {
            case 0:  a = '0'; break;  case 1:  a = 'УК'; break; case 2:  a = 'ПР&М'; break;
            case 3:  a = '0'; break;  case 4:  a = '0'; break;  case 5:  a = '0'; break;
            case 6:  a = '0'; break;  case 7:  a = '0'; break;  case 8:  a = 'Z0'; break;
            case 9:  a = 'Z1'; break; case 10: a = 'Z2'; break; case 11: a = 'Z3'; break;
            case 12: a = 'Z4'; break; case 13: a = 'Z5'; break; case 14: a = 'Z6'; break;
            case 15: a = 'Z7'; break;
        }
        let tmp;
        switch (w7 << 1 | w11) {
            case 0: tmp = 'ОМ'; break;
            case 1: tmp = 'КОН ПДП'; break;
            case 2: tmp = 'ft'; break;
            case 3: tmp = '1'; break;
        }
        switch (w2) {
            case 0:  b = '0'; break;  case 1:  b = `cnst[${fmt(w9,1)}]`; break;
            case 2:  b = `РЖ[${tmp}]`; break;
            case 3:  b = 'М'; break;  case 4:  b = 'A1'; break; case 5:  b = 'A2'; break;
            case 6:  b = 'A3'; break; case 7:  b = 'A4'; break; case 8:  b = 'Z0'; break;
            case 9:  b = 'Z1'; break; case 10: b = 'Z2'; break; case 11: b = 'Z3'; break;
            case 12: b = 'Z4'; break; case 13: b = 'Z5'; break; case 14: b = 'Z6'; break;
            case 15: b = 'Z7'; break;
        }
        if (w11 && w2 !== 2) b = '~' + b;
        if (b === '~0') b = '-1';
        op = `${a} ${ops.charAt(w4)} ${b}`;
        if (op.startsWith('0 + ')) op = op.substring(4);
        else if (op.endsWith(' + 0')) op = op.substring(0, op.length - 4);
        else if (op.endsWith(' + -1')) op = op.substring(0, op.length - 5) + ' - 1';
        if (w4 === 1 || w4 === 4) op += ' + 1';
        else if (w4 === 3) op += ' + P3';
        if (op.startsWith('0 + ')) op = op.substring(4);
        if (w7) op = `BCD(${op})`;
        switch (w4) {
            case 0: case 1: case 5: case 6:
                op = `${op} -> Σ0|P2`; break;
            case 2: case 3: case 4:
                op = `${op} -> Σ0|P2, P3 := P2`; break;
            case 7:
                op = `P3 | [(${op} -> Σ0|P2) >> 1], P3 := Σ<1>`; break;
        }
        op = `Z${w3} := ${op}`;
        switch (w1) {
            case 3: op = `М|${op}`; break;  case 4: op = `A1|${op}`; break;
            case 5: op = `A2|${op}`; break; case 6: op = `A3|${op}`; break;
            case 7: op = `A4|${op}`; break;
        }
        if (w8 === 15) op = `УК|${op}`;
        buf += op + '; ';
        let main = '';
        switch (w8) {
            case 0: main = (w10 === 1) ? 'ОТК НМЛ' : ''; break;
            case 1: main = (w10 === 1) ? 'ПЕР Н/В [Z5<1>]' : 'Вв := 0'; break;
            case 2: main = (w10 === 1) ? 'ВКЛ ОСВ' : 'ОПР СКЛ'; break;
            case 3: main = (w10 === 1) ? 'ВКЛ Х/Э [Z5<1>]' : 'УПР := Σ|Z6'; break;
            case 4: main = (w10 === 1) ? 'Ур ЗП 0|1 := ? [Z5<1>]' : 'ВыВ := Σ|Z6'; break;
            case 5: main = (w10 === 1) ? 'ОПР Р/П [Z5<1> := ?]' : 'ОМ := Σ<1>'; break;
            case 6: main = (w10 === 1) ? 'ОПР СИ [Z5<1> := ?]' : 'Ш1 := 0'; break;
            case 7: main = (w10 === 1) ? 'ОПР ИИ [Z5<1> := ?]' : 'Вв := 1'; break;
            case 8: main = 'CC'; break;
            case 9: main = 'CA1'; break;
            case 10: main = 'CA3'; break;
            case 11: main = 'ЗпCy'; break;
            case 12: main = 'ЗпCx'; break;
            case 13: main = 'ЗпY'; break;
            case 14: main = 'ЗпX'; break;
        }
        buf += main + '; ';
        let dop = '';
        switch (w10) {
            case 2:  dop = 'Z0 := 0'; break;      case 3:  dop = 'УС ПЕР по Σ'; break;
            case 4:  dop = 'Z0<1> := ~Σ0'; break; case 5:  dop = 'Z0<2> := Σ0'; break;
            case 6:  dop = 'ОП := 1'; break;      case 7:  dop = 'P4 := P2'; break;
            case 8:  dop = 'Z0<1> := 1'; break;   case 9:  dop = 'Z0<2> := 1'; break;
            case 10: dop = 'Z0<3> := 1'; break;   case 11: dop = 'Z0<4> := 1'; break;
            case 12: dop = 'Z0<1> := 0'; break;   case 13: dop = 'Z0<2> := 0'; break;
            case 14: dop = 'Z0<3> := 0'; break;   case 15: dop = 'Z0<4> := 0'; break;
        }
        buf += dop + '; ';
        buf += stack;
        return buf;
    },
    disassembleInstruction = a => [
        a + 1 & 0xfff, fmt(memo.rdROM(a + 4096), 8) + fmt(memo.rdROM(a), 8)
    ],
    setRegisters = r => {
        let s = '';
        for (let i = 1; i < r.length; i += 2) {
            const reg = r[i].toLowerCase(),
                  n = parseInt(r[i + 1], 16);
            switch (reg) {
                case 'z0': Z0 = n & 0xf; break;   case 'z1': Z1 = n & 0xf; break;
                case 'z2': Z2 = n & 0xf; break;   case 'z3': Z3 = n & 0xf; break;
                case 'z4': Z4 = n & 0xf; break;   case 'z5': Z5 = n & 0xf; break;
                case 'z6': Z6 = n & 0xf; break;   case 'z7': Z7 = n & 0xf; break;
                case 'a1': A1 = n & 0xf; break;   case 'a2': A2 = n & 0xf; break;
                case 'a3': A3 = n & 0xf; break;   case 'a4': A4 = n & 0xf; break;
                case 'м':  M = n & 0xf; break;    case 'ук': YK = n & 0xf; break;
                case 'ом': OM = n & 0x1; break;   case 'оп': OP = n & 0x1; break;
                case 'вв': Bb = n & 0x1; break;
                case 'p2': P2 = n & 0x1; break;   case 'уп2': YP2 = n & 0x1; break;
                case 'e': zbus = n & 0xf; break;  case 'p4': P4 = n & 0x1; break;
                case 'p3': P3 = n & 0x1; break;   case 'уп1': YP1 = n & 0x1; break;
                case 'ш1': SH = n & 0x1; break;
                case 'влр': BLP = n & 0x1; break; case 'ппр': PPR = n & 0x1; break;
                case 'пдп': PDP = n & 0x1; break; case 'ск1': TL1 = n & 0x1; break;
                case 'пр': PP = n & 0xf; break;   case 'pc': setPC(n & 0xfff); break;
                default: s += ' ' + reg; break;
            }
        }
        return s.length ? `unknown register(s): ${s.trim()}` : s;
    },
    cpuStatus = () => `  0 1 2 3 4 5 6 7   1 2 3 4   2 3 4|` +
            `.Z;:${fmt(Z0,1)} ${fmt(Z1,1)} ${fmt(Z2,1)} ${fmt(Z3,1)} ${fmt(Z4,1)} ${fmt(Z5,1)} ` +
            `${fmt(Z6,1)} ${fmt(Z7,1)} .A;:${fmt(A1,1)} ${fmt(A2,1)} ${fmt(A3,1)} ${fmt(A4,1)} ` +
            `.P;:${fmt(P2,1)} ${fmt(P3,1)} ${fmt(P4,1)}|` +
            `.УК;:${fmt(YK,1)} .М;:${fmt(M,1)} .Σ;:${fmt(zbus,1)} .Адр;:${fmt(A,4)} ` +
            `.ОМ;:${fmt(OM,1)} .ОП;:${fmt(OP,1)}|` +
            `.Ш1;:${fmt(SH,1)} .ВЛР;:${fmt(BLP,1)} .ППР;:${fmt(PPR,1)} .СК1;:${fmt(TL1,1)} ` +
            `.ПДП;:${fmt(PDP,1)}|` +
            `.Вв;:${fmt(Bb,1)} .СИМ;:${fmt(CIM,1)} ` +
            `.УПР;:${fmt(YPR,2)} .ВыВ;:${fmt(ByB,2)}|` +
            `.S0;:${fmt(memo.S[0],5)} .S1;:${fmt(memo.S[1],5)} .S2;:${fmt(memo.S[2],5)} ` +
            `.S3;:${fmt(memo.S[3],5)}|` +
            `.ПР;:${fmt(PP,2)} .УП2;:${fmt(YP2,1)} .УП1;:${fmt(YP1,1)} .Пред;:${fmt(PREV,3)}|`,
    getPC = () => asm_mode ? memo.rds(0x7f1e) << 8 | memo.rds(0x7f1f) : CURRENT,
    setPC = v => {
        CURRENT = PREV = v & 0xfff;
        decode();
    },
    step = () => {
        let tmp, abus, bbus;
        const lat_p3 = P3,
        add = c => {
            zbus = abus + bbus + c; P2 = 0;
            if (w7) {
                if (zbus > 9) { zbus -= 10; P2 = 1; }
            }
            else if (zbus & 0x10) { P2 = 1; zbus &= 0xf; }
        };
        if (trace_mode && memo.rds(0x7f1e) & 0x80) {
            const stat = cpuStatus().substr(36).replaceAll('.', '').replaceAll(';:', ':')
                    .replaceAll('|Ш1', '|\n     Ш1').replaceAll('|S0', '|\n     S0');
            trace_buff.push(`${fmt(CURRENT, 3)}: ${disasmMC()}\n     ${stat}\n`);
        }
        switch (w1) {
            case 1:  abus = YK; break; case 2:  abus = PP & M; break;
            case 8:  abus = Z0; break; case 9:  abus = Z1; break;
            case 10: abus = Z2; break; case 11: abus = Z3; break;
            case 12: abus = Z4; break; case 13: abus = Z5; break;
            case 14: abus = Z6; break; case 15: abus = Z7; break;
            default: abus = 0b0000; break;
        }
        switch (w2) {
            case 0:  bbus = 0b0000; break;
            case 1:  bbus = w9; break;
            case 2:
                const bsel = w7 << 1 | w11;
                switch (bsel) {
                    case 0: tmp = OM; break;  case 1: tmp = PDP; break;
                    case 2: tmp = tau; break; case 3: tmp = 1; break;
                }
                bbus = SH << 3 | BLP << 2 | PPR << 1 | tmp;
                break;
            case 3:  bbus = M; break;
            case 4:  bbus = A1; break; case 5:  bbus = A2; break;
            case 6:  bbus = A3; break; case 7:  bbus = A4; break;
            case 8:  bbus = Z0; break; case 9:  bbus = Z1; break;
            case 10: bbus = Z2; break; case 11: bbus = Z3; break;
            case 12: bbus = Z4; break; case 13: bbus = Z5; break;
            case 14: bbus = Z6; break; case 15: bbus = Z7; break;
        }
        if (w11 && w2 !== 2) {
            const bdc = w7 ? 0b1001 : 0b1111;
            bbus = bdc - bbus & 0xf;
        }
        switch (w4) {
            case 0: add(0); break;
            case 1: add(1); break;
            case 2: add(0); P3 = P2; break;
            case 3: add(P3); P3 = P2; break;
            case 4: add(1); P3 = P2; break;
            case 5: add(0); zbus = abus & bbus; break;
            case 6: add(0); zbus = abus ^ bbus; break;
            case 7: add(0); tmp = P3; P2 = P3 = zbus & 0x1; zbus = zbus >> 1 | tmp << 3; break;
        }
        if (w8 > 7)
            if (w8 < 11) {
                switch (w8) {
                    case 8:  A = 0xff00 | w9 << 4 | Z3; break;
                    case 9:  A = (A1 & 0x7) << 12 | A2 << 8 | Z2 << 4 | Z3; break;
                    case 10: A = (A3 & 0x7) << 12 | A4 << 8 | Z2 << 4 | Z3; break;
                }
                if (w3 < 6) {
                    tmp = memo.rds(A);
                    Z6 = tmp >> 4 & 0xf; Z7 = tmp & 0xf;
                    if ((A & 0x7fb0) === 0x7fb0 || (A & 0x7ff0) === 0x7ff0) indcnt = 3000;
                }
            }
            else switch (w8) {
                case 11: A = 0xff00 | w9 << 4 | Z3; memo.wrs(A, false, zbus); break;
                case 12: A = 0xff00 | w9 << 4 | Z3; memo.wrs(A, true, zbus); break;
                case 13: memo.wrs(A, false, zbus); break;
                case 14: memo.wrs(A, true, zbus); break;
            }
        let data = null;
        PREV = CURRENT;
        if (JMP !== null) {
            CURRENT = JMP; JMP = null;
        } else {
            CURRENT = PAD << 2;
            if (w10 === 3) CURRENT |= zbus;
            if (PX2 < 2) CURRENT |= PX2 << 1;
            else switch (PX2) {
                case 2: if (Z0 & 0x2) CURRENT |= 0x2; break;
                case 3: if (Z0 & 0x8) CURRENT |= 0x2; break;
                case 4: if (OP) { CURRENT |= 0x2; OP = 0; } break;
                case 5: if (P2) CURRENT |= 0x2; break;
                case 6:
                    if (Bb === 0) {
                        if (YPR === 0) data = memo.input(0x00);                 // keyboard
                        if (data !== null) {
                            Z4 = data >> 4; Z5 = data & 0xf; Bb = 1;
                        }
                    }
                    if (Bb) CURRENT |= 0x2;
                    break;
                case 7: if (YP2) { CURRENT |= 0x2; YP2 = 0; } break;
            }
            if (PX1 < 2) CURRENT |= PX1;
            else switch (PX1) {
                case 2: if (Z0 & 0x1) CURRENT |= 0x1; break;
                case 3: if (Z0 & 0x4) CURRENT |= 0x1; break;
                case 4: if (zbus === 0) CURRENT |= 0x1; break;
                case 5: if (P4) CURRENT |= 0x1; break;
                case 6: if (lat_p3) CURRENT |= 0x1; break;
                case 7: if (YP1) { CURRENT |= 0x1; YP1 = 0; } break;
            }
        }
        if (w1 > 2 && w1 < 8) switch (w1) {
            case 3: M = zbus; break;  case 4: A1 = zbus; break;
            case 5: A2 = zbus; break; case 6: A3 = zbus; break;
            case 7: A4 = zbus; break;
        }
        switch (w3) {
            case 0: Z0 = zbus; break; case 1: Z1 = zbus; break;
            case 2: Z2 = zbus; break; case 3: Z3 = zbus; break;
            case 4: if (data === null) Z4 = zbus; break;
            case 5: if (data === null) Z5 = zbus; break;
            case 6: Z6 = zbus; break; case 7: Z7 = zbus; break;
        }
        if (w8 === 15) {
            YK = zbus;
            if (w10 === 1 && YK === 6) memo.segs(A, S);                         // segments
        }
        else if (w8 < 8)
            if (w10 !== 1) switch (w8) {
                case 1: Bb = 0; break;
                case 2: Z5 = Z5 & 0b1110 | TL1; break;
                case 3: YPR = Z6 << 4 | zbus; break;
                case 4: ByB = Z6 << 4 | zbus; if (YPR !== 0) CIM = 0; break;
                case 5: OM = zbus & 0x1; break;
                case 6: SH = 0; break;
                case 7: Bb = 1; if (CIM === 0) CIM = 1; break;
            } else {
                tmp = memo.tape.process(w8, Z5, cycles);                        // tape
                if (tmp !== null) Z5 = Z5 & 0b1110 | tmp & 0x1;
            }
        if (w10 > 1) switch (w10) {
            case 2:  Z0 = 0; break;
            case 4:  Z0 = Z0 & 0b1110 | ((zbus === 0) ? 0x0 : 0x1); break;
            case 5:  Z0 = Z0 & 0b1101 | ((zbus === 0) ? 0x1 : 0x0) << 1; break;
            case 6:  OP = 1; break;
            case 7:  P4 = P2; break;
            case 8:  Z0 |= 0b0001; break; case 9:  Z0 |= 0b0010; break;
            case 10: Z0 |= 0b0100; break; case 11: Z0 |= 0b1000; break;
            case 12: Z0 &= 0b1110; break; case 13: Z0 &= 0b1101; break;
            case 14: Z0 &= 0b1011; break; case 15: Z0 &= 0b0111; break;
        }
        decode(); cycles++;
        if ((cycles & 0x3f) === 0) tau ^= 1;
        if (indcnt > 0) indcnt--;
        return true;
    },
    setJMP = v => JMP = v & 0xfff,
    setTrgs = v => {
        if (v & 0x8) SH = 1;
        else {
            BLP = (v & 0x4) ? 1 : 0;
            PPR = (v & 0x2) ? 1 : 0;
        }
    },
    asmMode = v => (v === undefined) ? asm_mode : asm_mode = v,
    traceMode = v => (v === undefined) ? trace_mode : trace_mode = v;
    return {
        reset, disassembleInstruction, disasmMC, setRegisters, cpuStatus, getPC, setPC, step,
        setJMP, setTrgs, asmMode, traceMode, trace_buff, decode,
        'ticks': () => cycles, 'clearLights': () => OM = OP = 0,
        'getState': () => OM << 6 | OP << 5 | (YPR ? 1 : 0) << 4 | Bb << 3 |    // lights
                ((memo.rds(0x7f1e) & 0x80) ? 1 : 0) << 2 | BLP << 1 | PPR |     // display
                ((indcnt > 0) ? 1 : 0) << 7                                     // indication
    };
}

class Monitor_D3_128 extends Monitor {
    constructor(emu) {
        super(emu, undefined, undefined, 220);
        this.maddr = 0;
    }
    async handler(parms, cmd) {
        let tmp;
        try { switch (cmd) {
            case 'd': case 'm': case 'r': case 'w': case 'find':
                this.emu.D_WDT = 5; this.emu.D_AMS = 0x1ffff;
                tmp = this.addr; this.addr = this.maddr;
                await super.handler(parms, cmd);
                this.emu.D_WDT = 3; this.emu.D_AMS = 0xfff;
                this.maddr = this.addr; this.addr = tmp;
                break;
            case 'reset': this.emu.memo.CPU.cpu.reset(); break;
            case 'asm':
                if (this.emu.CPU.RUN) { console.error('already running'); break; }
                if (parms.length < 2) { console.error('missing addr (dec)'); break; }
                this.emu.CPU.STOP = pi(parms[1], false) & 0x7fff | 0x8000;
                this.emu.memo.CPU.cpu.asmMode(true);
                console.warn('ready to start program');
                await this.emu.CPU.run();
                this.emu.memo.CPU.cpu.asmMode(false);
                this.emu.memo.CPU.cpu.setTrgs(0x8);
                this.emu.CPU.run();
                break;
            case 'trace':
                if (parms.length < 2) { console.error('missing cond'); break; }
                tmp = parms[1];
                if (tmp === '0') this.emu.memo.CPU.cpu.traceMode(false);
                else {
                    
                    this.emu.memo.CPU.cpu.traceMode(true);
                }
                break;
            case 'tbuff':
                console.log(this.emu.memo.CPU.cpu.trace_buff);
                this.emu.memo.CPU.cpu.trace_buff.length = 0;
                break;
            default: await super.handler(parms, cmd); break;
        } } catch (e) { console.error(e.stack); }
    }
}

async function main() {
    const [scr_elem, kbd_elem, con_elem] = createUI(
        addTab('emul', 'EMULATOR', 1, true),
        'd3', 'd31', '36px', 34, 7, 'calc(36px / 10)', '', '', `
@font-face { font-family: 'Nixie'; src: url('d3_28/RobotoMono.ttf'); }
.scr_d3 { background-color: #286828; color: #d3a000; font: 200 32px Nixie; font-weight: 350;
          border: none; resize: none; height: 100px; }
.scr_cont { display: flex; align-items: center; }
.ivkey { background-color: var(--onbackground); color: var(--background); }
.sbg { font-weight: 900; }
.sbgf { font-size: 14px; }
.sbgf2 { font-size: 12px; }
.sp6 { grid-column: span 6; }
.sp24 { grid-column: span 24; }
.signal { width: 18px; height: 18px; border: 1px solid var(--onbackground); border-radius: 10px;
          text-align: center; font-weight: 100; margin-top: 7px; }
.sgnon { background-color: #dc143c; }
        `, `
<div class='section sec_d3 sec_d3_left'>
    <div class='sp2'></div>
    <div class='key key_d3'>80.</div><div class='key key_d3'>40.</div>
    <div class='key key_d3'>20.</div><div class='key key_d3'>10.</div>
    <div class='sp24'></div>
    <div class='sp2'></div>
    <div class='key key_d3'>00</div><div class='key key_d3'>01</div><div class='key key_d3'>02</div>
    <div class='key key_d3'>03</div><div class='key key_d3'>04</div><div class='key key_d3'>05</div>
    <div class='key key_d3'>06</div><div class='key key_d3'>07</div><div class='key key_d3'>08</div>
    <div class='key key_d3'>09</div><div class='key key_d3'>10</div><div class='key key_d3'>11</div>
    <div class='key key_d3'>12</div><div class='key key_d3'>13</div><div class='key key_d3'>14</div>
    <div class='key key_d3'>15</div>
    <div class='key key_d3 ivkey'>Р</div>
    <div class='key key_d3'>С</div><div class='key key_d3'>НМ</div>
    <div class='sp2'></div><div class='key key_d3'>М</div><div class='key key_d3'>ОП</div>
    <div class='key key_d3'>1/X</div><div class='key key_d3'>СК</div>
    <div class='sp2'></div><div class='key key_d3'>7</div><div class='key key_d3'>8</div>
    <div class='key key_d3'>9</div>
    <div class='sp2'></div><div class='key key_d3 sbg'>&#9671;</div>
    <div class='key key_d3 sbgf'>÷</div><div class='key key_d3'>÷П</div>
    <div class='key key_d3'>ЗЛ</div>
    <div class='key key_d3'>В</div><div class='key key_d3'>КП</div>
    <div class='key key_d3'>ПШ</div>
    <div class='sp2'></div><div class='key key_d3'>СЛ</div><div class='key key_d3'>&#8730;X</div>
    <div class='key key_d3'>X&#x00b2;</div><div class='key key_d3'>ЗН</div>
    <div class='sp2'></div><div class='key key_d3'>4</div><div class='key key_d3'>5</div>
    <div class='key key_d3'>6</div>
    <div class='sp2'></div><div class='key key_d3 i'>&#x21c5;</div>
    <div class='key key_d3 sbgf'>×</div><div class='key key_d3'>×П</div>
    <div class='key key_d3'>&#x21c5;П</div>
    <div class='key key_d3'>ПВ</div><div class='key key_d3'>НШ</div>
    <div class='key key_d3'>ИШ</div>
    <div class='sp2'></div><div class='key key_d3 sbg'>&#9655;</div>
    <div class='key key_d3'>10&#x02e3;</div><div class='key key_d3'>lg X</div>
    <div class='key key_d3'>Е</div>
    <div class='sp2'></div><div class='key key_d3'>1</div><div class='key key_d3'>2</div>
    <div class='key key_d3'>3</div>
    <div class='sp2'></div><div class='key key_d3 i'>&#8595;</div>
    <div class='key key_d3 sbgf'>-</div><div class='key key_d3'>П-</div>
    <div class='key key_d3'>ВП</div>
    <div class='key key_d3'>П</div><div class='key key_d3'>Ш</div>
    <div class='key key_d3'>ШН</div>
    <div class='sp2'></div><div class='key key_d3'>S</div>
    <div class='key key_d3 sbgf2'>e&#x02e3;</div><div class='key key_d3'>ln X</div>
    <div class='key key_d3 sbgf'>&#x03c0;</div>
    <div class='sp2'></div><div class='key key_d3 sp4'>0</div>
    <div class='key key_d3 sbgf'>,</div>
    <div class='sp2'></div><div class='key key_d3 i'>&#8593;</div>
    <div class='key key_d3 sbgf'>+</div><div class='key key_d3'>П+</div>
    <div class='key key_d3'>ЗП</div>
</div>  `),
        scr = document.createElement('div'),
        elem = document.createElement('textarea');
    elem.id = scr_elem.id; elem.className = 'scr_d3';
    elem.addEventListener('click', e => kbd_elem['data-inp'].focus());
    scr.className = 'scr_cont';
    scr.innerHTML = `<span style='padding-left: 15px;'>
<div id='d3_ERR_M' class='signal'>М</div>
<div id='d3_ERR_P' class='signal'>П</div>
<div id='d3_U' class='signal'>У</div>
</span>`;
    scr.appendChild(elem);
    scr_elem.replaceWith(scr);
    const con = Indicator_D3_128(elem), tape = NML(),
          mem = new Memo_D3_128(con, tape),
          cpu = new GenCpu(mem, 0),
          emu = new Emulator_D3_128(cpu, mem),
          mon = new Monitor_D3_128(emu),
          kbd = new Kbd_D3_128(kbd_elem, con, con_elem, cpu.cpu);
    mem.kbd = kbd;
    con.setMemo(mem);
    console.log(mem.loadROM(await loadFile('d3_28/pel3_065_001__rom.txt', true)));
    cpu.cpu.reset();
    term.setPrompt('> ');
    while (true) await mon.exec(await term.prompt());
}
