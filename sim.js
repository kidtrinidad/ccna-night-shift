/* A small Cisco IOS command-line simulator for practice labs.
   It models modes, abbreviations, interfaces, passwords, banners, IPv4/IPv6 addressing,
   show commands, saving, and ping to hosts defined by the lab. It is a teaching aid, not full IOS. */
(function(){
const ipN=s=>{const m=/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);if(!m)return null;const o=m.slice(1).map(Number);if(o.some(x=>x>255))return null;return((o[0]<<24)|(o[1]<<16)|(o[2]<<8)|o[3])>>>0};
const ipS=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255].join('.');
const maskLen=m=>{let b=m.toString(2).padStart(32,'0');return /^1*0*$/.test(b)?b.indexOf('0')<0?32:b.indexOf('0'):-1};
const IFN=[['gigabitethernet','GigabitEthernet',/^g(i(g(a(b(i(t(e(t(h(e(r(n(e(t)?)?)?)?)?)?)?)?)?)?)?)?)?)?$/],['fastethernet','FastEthernet',/^f(a(s(t(e(t(h(e(r(n(e(t)?)?)?)?)?)?)?)?)?)?)?$/],['serial','Serial',/^s(e(r(i(a(l)?)?)?)?)?$/],['loopback','Loopback',/^lo(o(p(b(a(c(k)?)?)?)?)?)?$/],['vlan','Vlan',/^v(l(a(n)?)?)?$/]];
function normIf(str){
  const m=/^([a-z]+)\s*([\d\/]+)$/i.exec(str.trim());if(!m)return null;
  const t=m[1].toLowerCase();for(const [,full,re] of IFN)if(re.test(t))return full+m[2];return null;
}
const SHORT=n=>n.replace('GigabitEthernet','Gi').replace('FastEthernet','Fa').replace('Serial','Se').replace('Loopback','Lo').replace('Vlan','Vl');

/* expand an IPv6 address to 8 groups, or null */
function v6exp(a){
  a=a.toLowerCase();if(!/^[0-9a-f:]+$/.test(a)||(a.match(/::/g)||[]).length>1)return null;
  let [h,t]=a.includes('::')?a.split('::'):[a,null];
  const H=h?h.split(':'):[],T=t?t.split(':'):[];
  if(t===null&&H.length!==8)return null;
  const fill=8-H.length-T.length;if(fill<0||(t!==null&&fill<1))return null;
  const g=[...H,...Array(t===null?0:fill).fill('0'),...T];
  if(g.some(x=>!/^[0-9a-f]{1,4}$/.test(x)))return null;
  return g.map(x=>x.padStart(4,'0'));
}
function v6short(g){
  const h=g.map(x=>x.replace(/^0+(?=.)/,''));let bs=-1,bl=0;
  for(let i=0;i<8;){if(h[i]==='0'){let j=i;while(j<8&&h[j]==='0')j++;if(j-i>bl&&j-i>1){bs=i;bl=j-i}i=j}else i++}
  if(bs<0)return h.join(':');return h.slice(0,bs).join(':')+'::'+h.slice(bs+bl).join(':');
}
function eui64(mac,prefix){ /* mac like 0011.2233.4455 */
  const hx=mac.replace(/[^0-9a-f]/gi,'').toLowerCase();const b=hx.match(/../g).map(x=>parseInt(x,16));
  b[0]^=2;const e=[b[0],b[1],b[2],0xff,0xfe,b[3],b[4],b[5]];
  const g=[];for(let i=0;i<8;i+=2)g.push(((e[i]<<8)|e[i+1]).toString(16).padStart(4,'0'));
  return prefix.slice(0,4).concat(g);
}

class Device{
  constructor(lab){
    this.lab=lab;this.kind=lab.device||'router';
    this.hostname=lab.hostname||(this.kind==='switch'?'Switch':'Router');
    this.mode='user';this.cur=null;this.lineSel=null;
    this.ifs={};
    for(const [n,mac] of (lab.interfaces||[])){
      this.ifs[n]={name:n,mac,ip:null,mask:null,v6:[],ll:null,shut:this.kind==='router'||n.startsWith('Vlan'),desc:'',v6on:false};
    }
    this.secret=null;this.enpw=null;this.lines={con:{pw:null,login:false},vty:{pw:null,login:false,ssh:false}};
    this.motd=null;this.encrypt=false;this.v6routing=false;this.gw=null;this.domain=null;this.lookup=true;this.users={};
    this.startup=null;this.banner=null;this.history=[];
  }
  prompt(){return this.hostname+{user:'>',priv:'#',config:'(config)#',if:'(config-if)#',line:'(config-line)#'}[this.mode]}
  linkUp(n){return !!(this.lab.connected||[]).includes(n)}
  ifStatus(i){
    if(i.shut)return ['administratively down','down'];
    if(i.name.startsWith('Loopback'))return ['up','up'];
    if(i.name.startsWith('Vlan'))return ['up',(this.lab.connected||[]).length?'up':'down'];
    return this.linkUp(i.name)?['up','up']:['down','down'];
  }
  ll(i){ if(!i.ll&&i.mac)i.ll=v6short(eui64(i.mac,['fe80','0000','0000','0000']));return i.ll }
  run(){ return this.config(false) }
  config(forStartup){
    const L=['!','version 15.9','service timestamps log datetime msec'];
    L.push(this.encrypt?'service password-encryption':'no service password-encryption','!','hostname '+this.hostname,'!');
    if(this.secret)L.push('enable secret 9 $9$'+hash(this.secret));
    if(this.enpw)L.push('enable password '+(this.encrypt?'7 '+hash7(this.enpw):this.enpw));
    if(!this.lookup)L.push('no ip domain lookup');
    if(this.domain)L.push('ip domain name '+this.domain);
    for(const u in this.users)L.push(`username ${u} secret 9 $9$${hash(this.users[u])}`);
    if(this.v6routing)L.push('ipv6 unicast-routing');
    L.push('!');
    for(const n in this.ifs){const i=this.ifs[n];L.push('interface '+n);if(i.desc)L.push(' description '+i.desc);
      if(i.ip)L.push(` ip address ${i.ip} ${i.mask}`);else L.push(' no ip address');
      for(const a of i.v6)L.push(' ipv6 address '+a);
      if(i.v6on&&!i.v6.length)L.push(' ipv6 enable');
      if(i.shut)L.push(' shutdown');L.push('!');}
    if(this.gw)L.push('ip default-gateway '+this.gw);
    if(this.motd!=null)L.push('banner motd ^C'+this.motd+'^C');
    const pw=p=>this.encrypt?'7 '+hash7(p):p;
    L.push('!','line con 0');if(this.lines.con.pw)L.push(' password '+pw(this.lines.con.pw));if(this.lines.con.login)L.push(' '+(this.lines.con.login==='local'?'login local':'login'));
    L.push('line vty 0 4');if(this.lines.vty.pw)L.push(' password '+pw(this.lines.vty.pw));if(this.lines.vty.login)L.push(' '+(this.lines.vty.login==='local'?'login local':'login'));if(this.lines.vty.ssh)L.push(' transport input ssh');
    L.push('!','end');return L.join('\n');
  }
}
function hash(s){let h=5381;for(const c of s)h=((h*33)^c.charCodeAt(0))>>>0;return h.toString(36).padStart(7,'x')+'Qm1Zl4'}
function hash7(s){return '0'+[...s].map((c,i)=>((c.charCodeAt(0)^(0x15+i))&255).toString(16).padStart(2,'0').toUpperCase()).join('')}

/* command table: [mode(s), words..., handler]. words: literal keyword (prefix-matchable) or <arg> / <rest> / <if> */
const C=[];
const def=(modes,pat,fn,help)=>C.push({modes:modes.split(' '),pat:pat.split(' '),fn,help});
const PRIV='priv',CFG='config',ALLCFG='config if line';

def('user','enable',d=>{d.mode='priv'},'Turn on privileged commands');
def('priv','disable',d=>{d.mode='user'},'Turn off privileged commands');
def('user priv','exit',d=>{d.mode='user';return 'Session ended. Press Enter to log in again.'},'Exit from the EXEC');
def('priv','configure terminal',d=>{d.mode='config';return 'Enter configuration commands, one per line.  End with CNTL/Z.'},'Enter configuration mode');
def(ALLCFG,'end',d=>{d.mode='priv';d.cur=null},'Exit to privileged EXEC mode');
def('config','exit',d=>{d.mode='priv'},'Exit from configure mode');
def('if line','exit',d=>{d.mode='config';d.cur=null},'Exit to global configuration');
def('config','hostname <arg>',(d,a)=>{d.hostname=a[0]},'Set system\'s network name');
def('config','enable secret <arg>',(d,a)=>{d.secret=a[0]},'Assign the privileged level secret');
def('config','enable password <arg>',(d,a)=>{d.enpw=a[0]},'Assign the privileged level password');
def('config','service password-encryption',d=>{d.encrypt=true},'Encrypt system passwords');
def('config','no service password-encryption',d=>{d.encrypt=false},'');
def('config','no ip domain-lookup',d=>{d.lookup=false},'Disable DNS lookup of mistyped commands');
def('config','no ip domain lookup',d=>{d.lookup=false},'');
def('config','ip domain-name <arg>',(d,a)=>{d.domain=a[0]},'Define the default domain name');
def('config','ip domain name <arg>',(d,a)=>{d.domain=a[0]},'');
def('config','ip default-gateway <arg>',(d,a)=>{if(d.kind!=='switch')return '% Use a route on a router; this lab expects a switch.';if(ipN(a[0])==null)return '% Invalid address';d.gw=a[0]},'Specify default gateway (if not routing IP)');
def('config','ipv6 unicast-routing',d=>{d.v6routing=true},'Enable forwarding of IPv6 unicast packets');
def('config','username <arg> secret <arg>',(d,a)=>{d.users[a[0]]=a[1]},'Establish a local user');
def('config','crypto key generate rsa',d=>{if(!d.domain||/^(Router|Switch)$/.test(d.hostname))return '% Please define a hostname other than Router or Switch, and an ip domain name first.';d.rsa=true;return 'The name for the keys will be: '+d.hostname+'.'+d.domain+'\nHow many bits in the modulus [512]: 2048\n% Generating 2048 bit RSA keys, keys will be non-exportable...[OK]'},'Generate RSA keys for SSH');
def('config','banner motd <rest>',(d,a)=>{const s=a[0].trim();const c=s[0];const e=s.lastIndexOf(c);if(!c||e<=0)return '% Put the message between two matching characters, for example: banner motd #Authorized access only#';d.motd=s.slice(1,e)},'Set message of the day banner');
def(ALLCFG,'interface <if>',(d,a)=>{const n=normIf(a[0]);if(!n||!d.ifs[n])return `% Invalid interface. This device has: ${Object.keys(d.ifs).map(SHORT).join(', ')}`;d.cur=n;d.mode='if'},'Select an interface to configure');
def(ALLCFG,'line console 0',d=>{d.lineSel='con';d.mode='line'},'Console line');
def(ALLCFG,'line vty 0 <arg>',(d,a)=>{d.lineSel='vty';d.mode='line'},'Virtual terminal lines (Telnet/SSH)');
def('line','password <arg>',(d,a)=>{d.lines[d.lineSel].pw=a[0]},'Set a password');
def('line','login',d=>{d.lines[d.lineSel].login=true},'Enable password checking');
def('line','login local',d=>{d.lines[d.lineSel].login='local'},'Use local usernames');
def('line','transport input ssh',d=>{if(d.lineSel!=='vty')return '% Only valid on vty lines';d.lines.vty.ssh=true},'Allow only SSH');
def('if','ip address <arg> <arg>',(d,a)=>{
  const ip=ipN(a[0]),m=ipN(a[1]);if(ip==null||m==null)return '% Invalid input: use ip address A.B.C.D MASK, for example ip address 192.168.1.1 255.255.255.0';
  const len=maskLen(m);if(len<0||len===0)return `% Bad mask ${a[1]}: a mask must be continuous 1s then 0s.`;
  const net=(ip&m)>>>0,bc=(net|(~m>>>0))>>>0;if(len<31&&(ip===net||ip===bc))return `% Bad mask ${a[1]} for address ${a[0]} (that is the ${ip===net?'network':'broadcast'} address of its subnet).`;
  const i=d.ifs[d.cur];i.ip=a[0];i.mask=a[1]},'Set the IPv4 address of an interface');
def('if','no ip address',d=>{const i=d.ifs[d.cur];i.ip=i.mask=null},'');
def('if','ipv6 address <arg>',(d,a)=>{
  const i=d.ifs[d.cur];let s=a[0].toLowerCase();
  const m=/^([0-9a-f:]+)\/(\d{1,3})$/.exec(s);if(!m||+m[2]>128)return '% Use ipv6 address X:X::X/prefix, for example ipv6 address 2001:db8:acad:1::1/64';
  const g=v6exp(m[1]);if(!g)return '% Invalid IPv6 address';
  if(/^fe[89ab]/.test(g[0]))return '% That is a link-local address. Add "link-local" at the end, or use a global address.';
  const v=v6short(g).toUpperCase()+'/'+m[2];if(!i.v6.includes(v))i.v6.push(v);i.v6on=true},'Configure IPv6 address on interface');
def('if','ipv6 address <arg> eui-64',(d,a)=>{
  const i=d.ifs[d.cur];const m=/^([0-9a-f:]+)\/64$/i.exec(a[0]);if(!m)return '% EUI-64 needs a /64 prefix, for example ipv6 address 2001:db8:acad:1::/64 eui-64';
  const g=v6exp(m[1]);if(!g)return '% Invalid IPv6 prefix';const v=v6short(eui64(i.mac,g)).toUpperCase()+'/64';if(!i.v6.includes(v))i.v6.push(v);i.v6on=true;i.eui=true},'');
def('if','ipv6 address <arg> link-local',(d,a)=>{const i=d.ifs[d.cur];const g=v6exp(a[0]);if(!g||!/^fe[89ab]/.test(g[0]))return '% Link-local addresses start with FE80';i.ll=v6short(g);i.v6on=true},'');
def('if','ipv6 enable',d=>{d.ifs[d.cur].v6on=true},'Enable IPv6 on interface');
def('if','shutdown',d=>{d.ifs[d.cur].shut=true;return d.cur.startsWith('Vlan')?'':`%LINK-5-CHANGED: Interface ${d.cur}, changed state to administratively down`},'Shutdown the selected interface');
def('if','no shutdown',d=>{const i=d.ifs[d.cur];const was=i.shut;i.shut=false;if(!was)return '';const [s,p]=d.ifStatus(i);return s==='up'?`%LINK-3-UPDOWN: Interface ${d.cur}, changed state to up\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${d.cur}, changed state to ${p}`:`%LINK-3-UPDOWN: Interface ${d.cur}, changed state to down`},'Bring the interface up');
def('if','description <rest>',(d,a)=>{d.ifs[d.cur].desc=a[0].trim()},'Interface specific description');
def('user priv','show ip interface brief',d=>{
  const r=[['Interface','IP-Address','OK?','Method','Status','Protocol']];
  for(const n in d.ifs){const i=d.ifs[n],[s,p]=d.ifStatus(i);r.push([n,i.ip||'unassigned','YES',i.ip?'manual':'unset',s,p])}
  return fmt(r,[22,16,4,7,22,8])},'Brief summary of IPv4 interface status');
def('user priv','show ipv6 interface brief',d=>{
  const L=[];for(const n in d.ifs){const i=d.ifs[n],[s,p]=d.ifStatus(i);L.push(`${n.padEnd(24)}[${s}/${p}]`);
    if(i.v6on||i.v6.length){L.push('    '+(d.ll(i)||'').toUpperCase());for(const a of i.v6)L.push('    '+a.split('/')[0])}else L.push('    unassigned')}
  return L.join('\n')},'Brief summary of IPv6 interface status');
def('priv','show running-config',d=>'Building configuration...\n\nCurrent configuration:\n'+d.run(),'Current operating configuration');
def('priv','show startup-config',d=>d.startup?'Using startup configuration:\n'+d.startup:'startup-config is not present','Contents of startup configuration');
def('user priv','show version',d=>`Cisco IOS Software, ${d.kind==='switch'?'C2960 Software (C2960-LANBASEK9-M)':'ISR Software (X86_64_LINUX_IOSD-UNIVERSALK9-M)'}, Version 15.9(practice)\n${d.hostname} uptime is 12 minutes\nSystem image file is "flash:practice.bin"\n${Object.keys(d.ifs).length} interfaces\nConfiguration register is 0x2102`,'System hardware and software status');
def('user priv','show history',d=>d.history.slice(-10).map(h=>'  '+h).join('\n'),'Display the session command history');
def('priv','show interfaces <if>',(d,a)=>{const n=normIf(a[0]);const i=d.ifs[n];if(!i)return '% Invalid interface';const [s,p]=d.ifStatus(i);
  return `${n} is ${s}, line protocol is ${p}\n  Hardware is ${d.kind==='switch'?'Fast Ethernet':'iGbE'}, address is ${i.mac||'0000.0000.0000'} (bia ${i.mac||'0000.0000.0000'})\n${i.desc?'  Description: '+i.desc+'\n':''}${i.ip?`  Internet address is ${i.ip}/${maskLen(ipN(i.mask))}\n`:''}  MTU 1500 bytes, BW ${n.startsWith('Gig')?'1000000':'100000'} Kbit/sec\n  Full-duplex, ${n.startsWith('Gig')?'1000Mb/s':'100Mb/s'}, media type is RJ45\n     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored\n     0 output errors, 0 collisions, 0 interface resets`},'Interface status and configuration');
def('priv','copy running-config startup-config',d=>{d.startup=d.run();return 'Destination filename [startup-config]? \nBuilding configuration...\n[OK]'},'Save the configuration');
def('priv','write',d=>{d.startup=d.run();return 'Building configuration...\n[OK]'},'Write running configuration to memory');
def('priv','write memory',d=>{d.startup=d.run();return 'Building configuration...\n[OK]'},'Save the configuration');
def('user priv','ping <arg>',(d,a)=>{
  const t=a[0];const ip=ipN(t);let ok=false,why='';
  if(ip!=null){
    for(const n in d.ifs){const i=d.ifs[n];if(!i.ip)continue;const m=ipN(i.mask);const [,p]=d.ifStatus(i);
      if(((ipN(i.ip)&m)>>>0)===((ip&m)>>>0)){ if(p!=='up'){why=`(${n} is not up)`;continue} if(t===i.ip||(d.lab.hosts||[]).includes(t))ok=true; }}
    if(!ok&&d.gw&&(d.lab.hosts||[]).includes(t)&&d.lab.remote)ok=true;
    return `Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${t}, timeout is 2 seconds:\n${ok?'.!!!!':'.....'}\nSuccess rate is ${ok?'80 percent (4/5)':'0 percent (0/5)'}${ok?'':'\n'+(why||'(no up interface in that subnet, or no host answers there)')}`;
  }
  const g=v6exp(t);if(g){const s=v6short(g).toUpperCase();
    for(const n in d.ifs){const i=d.ifs[n];const [,p]=d.ifStatus(i);if(p!=='up')continue;
      if(i.v6.some(x=>x.split('/')[0]===s)||((d.lab.hosts6||[]).map(x=>x.toUpperCase()).includes(s)&&i.v6.some(x=>v6exp(x.split('/')[0]).slice(0,4).join()===g.slice(0,4).join())))ok=true}
    return `Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${t}, timeout is 2 seconds:\n${ok?'!!!!!':'.....'}\nSuccess rate is ${ok?'100 percent (5/5)':'0 percent (0/5)'}`;
  }
  return d.lookup?`Translating "${t}"...domain server (255.255.255.255)\n% Unrecognized host or address, or protocol not running.`:'% Unrecognized host or address, or protocol not running.'},'Send echo messages');

function fmt(rows,w){return rows.map(r=>r.map((c,i)=>String(c).padEnd(w[i])).join('').trimEnd()).join('\n')}

function match(d,line){
  const toks=line.trim().split(/\s+/);let cands=[];
  for(const c of C){
    if(!c.modes.includes(d.mode))continue;
    const a=[];let ok=true,ti=0;
    for(let pi=0;pi<c.pat.length;pi++){const p=c.pat[pi];
      if(p==='<rest>'){if(ti>=toks.length){ok=false;break}a.push(restOf(line.trim(),ti));ti=toks.length;break}
      if(p==='<if>'){if(ti>=toks.length){ok=false;break}a.push(toks.slice(ti).join(''));ti=toks.length;break}
      if(ti>=toks.length){ok=false;break}
      if(p==='<arg>'){a.push(toks[ti++]);continue}
      if(!p.startsWith(toks[ti].toLowerCase())){ok=false;break}ti++;
    }
    if(ok&&ti===toks.length)cands.push({c,a});
  }
  if(cands.length>1){ /* prefer exact keyword matches and longer patterns */
    const score=x=>x.c.pat.filter(p=>!p.startsWith('<')).length*10+x.c.pat.filter((p,i)=>toks[i]&&p===toks[i].toLowerCase()).length;
    cands.sort((x,y)=>score(y)-score(x));
  }
  return cands[0]||null;
}
function restOf(line,ti){const parts=line.match(/\S+\s*/g)||[];return parts.slice(ti).join('').trim()}

function help(d,line){
  const toks=line.trim()?line.trim().split(/\s+/):[];
  const seen=new Map();
  for(const c of C){if(!c.modes.includes(d.mode)||!c.help)continue;
    let ok=true;for(let i=0;i<toks.length;i++){const p=c.pat[i];if(!p||(!p.startsWith('<')&&!p.startsWith(toks[i].toLowerCase()))){ok=false;break}}
    if(!ok)continue;const nxt=c.pat[toks.length];if(!nxt)continue;if(!seen.has(nxt))seen.set(nxt,c.pat.length===toks.length+1?c.help:'');}
  if(!seen.size)return '% Unrecognized command';
  if(seen.has('<if>'))return Object.keys(d.ifs).map(n=>'  '+n).join('\n');
  return [...seen].map(([k,h])=>`  ${k.padEnd(18)}${h}`).join('\n');
}
function complete(d,line){
  const toks=line.split(/\s+/);const last=toks.pop();if(!last)return line;
  const opts=new Set();
  for(const c of C){if(!c.modes.includes(d.mode))continue;let ok=true;
    for(let i=0;i<toks.length;i++){const p=c.pat[i];if(!p||(!p.startsWith('<')&&!p.startsWith(toks[i].toLowerCase()))){ok=false;break}}
    const p=c.pat[toks.length];if(ok&&p&&!p.startsWith('<')&&p.startsWith(last.toLowerCase()))opts.add(p)}
  return opts.size===1?[...toks,[...opts][0]].join(' ')+' ':line;
}

function exec(d,raw){
  let line=raw.replace(/\s+$/,'');
  if(!line.trim())return '';
  if(line.trim().endsWith('?')){d.helped=true;return help(d,line.trim().slice(0,-1))}
  d.history.push(line.trim());
  if(/^do\s+/i.test(line.trim())&&d.mode!=='user'&&d.mode!=='priv'){const m=d.mode;d.mode='priv';const r=exec(d,line.trim().replace(/^do\s+/i,''));d.mode=m;return r}
  const m=match(d,line);
  if(!m){
    const toks=line.trim().split(/\s+/);
    if(['user'].includes(d.mode)&&/^(conf|sh(ow)? run|copy|wr)/i.test(line.trim()))return `% That command needs privileged mode. Type enable first.\n${' '.repeat(d.prompt().length)}^\n% Invalid input detected at '^' marker.`;
    if(d.mode!=='priv'&&d.mode!=='user'&&/^(sh(ow)?|copy|wr|ping)\b/i.test(line.trim()))return '% Invalid input detected at \'^\' marker.\n(Tip: in configuration mode, put "do" in front of show, ping or copy commands.)';
    return `${' '.repeat(d.prompt().length)}^\n% Invalid input detected at '^' marker.`;
  }
  const r=m.c.fn(d,m.a);return r||'';
}

/* UI: mount a terminal with tasks into el */
function mount(el,lab){
  let d=new Device(lab);
  el.classList.add('term');
  el.innerHTML=`<div class="th"><span>${esc(lab.title||'Console')}</span><span><button class="k" data-a="reset" title="Start over">Reset</button></span></div>
  <div class="out" role="log" aria-live="polite"></div>
  <div class="in"><span class="pr"></span><input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Command"><button class="k" data-a="tab">Tab</button><button class="k" data-a="q">?</button><button class="k" data-a="up">↑</button><button class="k" data-a="go">⏎</button></div>
  <ol class="tasks"></ol><div class="tsol"><details><summary>Show the solution commands</summary><pre>${esc((lab.solution||[]).join('\n'))}</pre></details></div>`;
  const out=el.querySelector('.out'),inp=el.querySelector('input'),pr=el.querySelector('.pr'),tl=el.querySelector('.tasks');
  let hi=-1;
  const print=(s,cls)=>{const n=document.createElement('div');n.textContent=s;if(cls)n.style.color=cls;out.appendChild(n);out.scrollTop=out.scrollHeight};
  const sync=()=>{pr.textContent=d.prompt();let done=0;tl.innerHTML=(lab.tasks||[]).map(t=>{let ok=false;try{ok=!!t.ok(d)}catch(e){}if(ok)done++;return `<li class="${ok?'d':''}">${esc(t.t)}</li>`}).join('');
    if(lab.tasks&&done===lab.tasks.length&&!el.dataset.won){el.dataset.won=1;print(`\n✓ All ${done} tasks complete. Nice work.`,'#3fd0e0');el.dispatchEvent(new CustomEvent('labdone',{bubbles:true}))}};
  const boot=()=>{out.textContent='';print(lab.intro||`${d.hostname} console. Type commands below. "?" lists what you can type, Tab completes a word.`,'#9cc3c9');print('');print('Press RETURN to get started.');sync()};
  const run=()=>{const v=inp.value;print(d.prompt()+v);if(d.motd!=null&&false)print(d.motd);const r=exec(d,v);if(r)print(r);inp.value='';hi=-1;sync()};
  inp.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();run()}
    else if(e.key==='Tab'){e.preventDefault();inp.value=complete(d,inp.value)}
    else if(e.key==='ArrowUp'){e.preventDefault();const h=d.history;if(h.length){hi=hi<0?h.length-1:Math.max(0,hi-1);inp.value=h[hi]}}
    else if(e.key==='ArrowDown'){e.preventDefault();const h=d.history;if(hi>=0){hi=Math.min(h.length,hi+1);inp.value=h[hi]||''}}
    else if(e.key==='?'){e.preventDefault();print(d.prompt()+inp.value+'?');d.helped=true;print(help(d,inp.value));sync()}
  });
  el.querySelector('.th').onclick=e=>{if(e.target.dataset.a==='reset'){d=new Device(lab);delete el.dataset.won;boot()}};
  el.querySelector('.in').onclick=e=>{const a=e.target.dataset.a;if(!a)return;
    if(a==='go')run();if(a==='tab')inp.value=complete(d,inp.value);
    if(a==='q'){print(d.prompt()+inp.value+'?');d.helped=true;print(help(d,inp.value));sync()}
    if(a==='up'){const h=d.history;if(h.length){hi=hi<0?h.length-1:Math.max(0,hi-1);inp.value=h[hi]}}
    inp.focus()};
  out.onclick=()=>inp.focus();
  boot();
  return {device:()=>d};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.IOSSim={Device,exec,mount,normIf,v6exp,v6short,eui64,ipN,ipS,maskLen};
})();
