'use strict';

// https://d3-28.ru/
// https://phantom.sannata.org/viewtopic.php?f=&t=29568

class Emulator_D3_128 extends Emulator {
    constructor(cpu, mem) {
        super(cpu, mem, 0);
        this.D_WDT = 3;
        this.D_DCW = 200;
        this.D_DRW = 300;
    }
    disassemble1(a) {
        return super.disassemble1(a);
    }
    debug_regs(wnd) {
        super.debug_regs(wnd);
    }
}

class Memo_D3_128 {
    constructor() {
        this.ram = new Uint8Array(0x10000);
        this.rom = new Array(8192);
        this.rom.fill(0);
        this.CPU = null;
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
    input(p) {
        return 0x00;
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
            addr++; count++;
        }
        return count;
    }
}

function Cpu(memo) { // 15ВМ128-018
    let CURRENT, PREV,
        cycles = 0;
    const reset = () => {
        cycles = 0;
        setPC(0b00000000000);
    },
    decode = () => {
        let code = memo.rdROM(CURRENT);
        code = memo.rdROM(CURRENT + 4096);
    },
    disasmMC = () => {
        let buf = '';
        return buf;
    },
    disassembleInstruction = a => [
        a + 1 & 0x7ff, fmt(memo.rdROM(a + 4096), 8) + fmt(memo.rdROM(a), 8)
    ],
    setRegisters = r => {
        let s = '';
        for (let i = 1; i < r.length; i += 2) {
            const reg = r[i].toLowerCase(),
                  n = parseInt(r[i + 1], 16);
            switch (reg) {
                default: s += ' ' + reg; break;
            }
        }
        return s.length ? `unknown register(s): ${s.trim()}` : s;
    },
    cpuStatus = () => `PREV:${fmt(PREV, 3)}`,
    getPC = () => CURRENT,
    setPC = v => {
        CURRENT = PREV = v & 0x7ff;
        decode();
    },
    step = () => {
        PREV = CURRENT; CURRENT = 0;
        decode(); cycles++;
        return true;
    };
    return {
        reset, disassembleInstruction, disasmMC, setRegisters, cpuStatus, getPC, setPC, step,
        'ticks': () => cycles
    };
}

class Monitor_D3_128 extends Monitor {
    constructor(emu) {
        super(emu, undefined, undefined, 220);
    }
    async handler(parms, cmd) {
        let tmp;
        try { switch (cmd) {
            default: await super.handler(parms, cmd); break;
        } } catch (e) { console.error(e.stack); }
    }
}

async function main() {
    const mem = new Memo_D3_128(),
          cpu = new GenCpu(mem, 0),
          emu = new Emulator_D3_128(cpu, mem),
          mon = new Monitor_D3_128(emu);
    console.log(mem.loadROM(await loadFile('d3_28/pel3_065_001__rom.txt', true)));
    cpu.cpu.reset();
    term.setPrompt('> ');
    while (true) await mon.exec(await term.prompt());
}
