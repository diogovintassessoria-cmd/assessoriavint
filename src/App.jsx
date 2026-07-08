import { useState, useEffect } from "react";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from "firebase/firestore";
import { db } from "./firebase";

const brl = v => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = s => s ? new Date(s + "T00:00:00").toLocaleDateString("pt-BR") : "—";

// ── Cores Vint ────────────────────────────────────────────────
const C = {
  bg:       "#0a0a0f",
  card:     "#111118",
  border:   "#1e1e2e",
  purple:   "#7c3aed",
  purpleL:  "#a855f7",
  purpleXL: "#c084fc",
  text:     "#f1f5f9",
  muted:    "#64748b",
  hover:    "#1a1a2e",
};

const inp = {
  width: "100%", background: "#0d0d1a", border: "1px solid #2a1f4e",
  borderRadius: 8, padding: "10px 14px", color: C.text, fontSize: 14,
  outline: "none", boxSizing: "border-box", fontFamily: "inherit",
};

const PAG = {
  pendente: { label: "Pendente", cor: "#a855f7", bg: "#a855f715" },
  pago:     { label: "Pago",     cor: "#10b981", bg: "#10b98115" },
  atrasado: { label: "Atrasado", cor: "#ef4444", bg: "#ef444415" },
};

const CON = {
  ativo:     { label: "Ativo",     cor: "#10b981" },
  encerrado: { label: "Encerrado", cor: "#64748b" },
  cancelado: { label: "Cancelado", cor: "#ef4444" },
};

function Campo({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontSize: 10, color: C.muted, display: "block", marginBottom: 5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" }}>{label}</label>
      {children}
    </div>
  );
}

function Overlay({ children, fechar }) {
  return (
    <div onClick={fechar} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, padding: 20, backdropFilter: "blur(4px)" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.card, borderRadius: 16, padding: 28, width: "100%", maxWidth: 500, border: "1px solid #2a1f4e", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 0 60px #7c3aed30" }}>
        {children}
      </div>
    </div>
  );
}

function Badge({ status, map }) {
  const st = map[status] || Object.values(map)[0];
  return <span style={{ background: st.cor + "20", color: st.cor, border: "1px solid " + st.cor + "50", borderRadius: 6, padding: "2px 10px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>{st.label}</span>;
}

export default function App() {
  const [aba, setAba] = useState("pag");
  const [clientes, setClientes] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [mPag, setMPag] = useState(false);
  const [ePagId, setEPagId] = useState(null);
  const [fp, setFp] = useState({ nome: "", servico: "", valor: "", vencimento: "", status: "pendente" });
  const [salvPag, setSalvPag] = useState(false);
  const [filtro, setFiltro] = useState("todos");
  const [buscaP, setBuscaP] = useState("");

  const [mCon, setMCon] = useState(false);
  const [eConId, setEConId] = useState(null);
  const [fc, setFc] = useState({ clienteId: "", titulo: "", descricao: "", valor: "", dataInicio: "", dataFim: "", status: "ativo", observacoes: "", linkContrato: "" });
  const [salvCon, setSalvCon] = useState(false);
  const [buscaC, setBuscaC] = useState("");
  const [detId, setDetId] = useState(null);

  useEffect(() => {
    const u1 = onSnapshot(query(collection(db, "clientes"), orderBy("criadoEm", "desc")),
      snap => { setClientes(snap.docs.map(d => ({ id: d.id, ...d.data() }))); setCarregando(false); });
    const u2 = onSnapshot(query(collection(db, "contratos"), orderBy("criadoEm", "desc")),
      snap => setContratos(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    return () => { u1(); u2(); };
  }, []);

  function abrirPag(c) {
    setEPagId(c?.id || null);
    setFp(c ? { nome: c.nome, servico: c.servico || "", valor: c.valor, vencimento: c.vencimento || "", status: c.status }
             : { nome: "", servico: "", valor: "", vencimento: "", status: "pendente" });
    setMPag(true);
  }

  async function salvarPag() {
    if (!fp.nome.trim() || !fp.valor) return;
    setSalvPag(true);
    const d = { ...fp, valor: parseFloat(fp.valor) };
    if (ePagId) await updateDoc(doc(db, "clientes", ePagId), d);
    else await addDoc(collection(db, "clientes"), { ...d, criadoEm: serverTimestamp() });
    setSalvPag(false); setMPag(false); setEPagId(null);
  }

  async function togglePago(c) {
    await updateDoc(doc(db, "clientes", c.id), { status: c.status === "pago" ? "pendente" : "pago" });
  }

  async function delPag(id) {
    if (confirm("Remover cliente?")) await deleteDoc(doc(db, "clientes", id));
  }

  function abrirCon(c) {
    setEConId(c?.id || null);
    setFc(c ? { clienteId: c.clienteId || "", titulo: c.titulo, descricao: c.descricao || "", valor: c.valor || "", dataInicio: c.dataInicio || "", dataFim: c.dataFim || "", status: c.status, observacoes: c.observacoes || "", linkContrato: c.linkContrato || "" }
            : { clienteId: "", titulo: "", descricao: "", valor: "", dataInicio: "", dataFim: "", status: "ativo", observacoes: "", linkContrato: "" });
    setMCon(true);
  }

  async function salvarCon() {
    if (!fc.titulo.trim()) return;
    setSalvCon(true);
    const d = { ...fc, valor: fc.valor ? parseFloat(fc.valor) : "" };
    if (eConId) await updateDoc(doc(db, "contratos", eConId), d);
    else await addDoc(collection(db, "contratos"), { ...d, criadoEm: serverTimestamp() });
    setSalvCon(false); setMCon(false); setEConId(null);
  }

  async function delCon(id) {
    if (confirm("Remover contrato?")) await deleteDoc(doc(db, "contratos", id));
  }

  const clisFiltrados = clientes.filter(c =>
    (filtro === "todos" || c.status === filtro) &&
    (c.nome?.toLowerCase().includes(buscaP.toLowerCase()) || (c.servico || "").toLowerCase().includes(buscaP.toLowerCase()))
  );

  const consFiltrados = contratos.filter(c => {
    const cl = clientes.find(x => x.id === c.clienteId);
    return c.titulo?.toLowerCase().includes(buscaC.toLowerCase()) || (cl?.nome || "").toLowerCase().includes(buscaC.toLowerCase());
  });

  const totalGeral    = clientes.reduce((s, c) => s + (c.valor || 0), 0);
  const totalPago     = clientes.filter(c => c.status === "pago").reduce((s, c) => s + (c.valor || 0), 0);
  const totalPendente = clientes.filter(c => c.status !== "pago").reduce((s, c) => s + (c.valor || 0), 0);
  const detalhe       = contratos.find(c => c.id === detId);

  const btnPrimary = { background: "linear-gradient(135deg, #7c3aed, #a855f7)", border: "none", color: "#fff", borderRadius: 8, padding: "10px 20px", cursor: "pointer", fontWeight: 700, fontSize: 13, letterSpacing: "0.03em" };
  const btnSecondary = { background: "transparent", border: "1px solid #2a1f4e", color: C.muted, borderRadius: 8, padding: "10px 16px", cursor: "pointer", fontWeight: 600, fontSize: 13 };
  const btnIcon = { background: "#1a1a2e", border: "1px solid #2a1f4e", color: C.muted, borderRadius: 6, padding: "5px 9px", cursor: "pointer", fontSize: 12 };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "Inter, system-ui, sans-serif", color: C.text }}>

      {/* Header */}
      <div style={{ background: C.card, borderBottom: "1px solid #2a1f4e", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: "linear-gradient(135deg, #7c3aed, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 14, letterSpacing: "0.05em" }}>V</div>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: C.purpleL, textTransform: "uppercase" }}>VINT ASSESSORIA</div>
            <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: "0.02em", marginTop: 1 }}>Gestão de Clientes</div>
          </div>
        </div>
        <button onClick={() => aba === "pag" ? abrirPag() : abrirCon()} style={btnPrimary}>
          {aba === "pag" ? "+ Novo Cliente" : "+ Novo Contrato"}
        </button>
      </div>

      {/* Abas */}
      <div style={{ background: C.card, borderBottom: "1px solid #2a1f4e", display: "flex", padding: "0 24px" }}>
        {[["pag", "💰", "Pagamentos"], ["con", "📄", "Contratos"]].map(([id, ic, txt]) => (
          <button key={id} onClick={() => setAba(id)}
            style={{ padding: "12px 20px", border: "none", borderBottom: aba === id ? "2px solid " + C.purpleL : "2px solid transparent", background: "transparent", color: aba === id ? C.purpleL : C.muted, fontWeight: 700, fontSize: 13, cursor: "pointer", letterSpacing: "0.03em", display: "flex", alignItems: "center", gap: 6 }}>
            <span>{ic}</span>{txt}
          </button>
        ))}
      </div>

      <div style={{ padding: 24, maxWidth: 1100, margin: "0 auto" }}>

        {/* ═══ PAGAMENTOS ═══ */}
        {aba === "pag" && <>
          {/* Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12, marginBottom: 24 }}>
            {[
              ["💰", "Total Geral",   brl(totalGeral),    C.purpleL],
              ["✅", "Recebido",      brl(totalPago),     "#10b981"],
              ["⏳", "A Receber",     brl(totalPendente), "#f59e0b"],
              ["👥", "Clientes",      clientes.length,    C.purpleXL],
            ].map(([ic, lb, vl, cr], i) => (
              <div key={i} style={{ background: C.card, borderRadius: 12, padding: "18px 16px", border: "1px solid #2a1f4e", position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: "linear-gradient(90deg, " + cr + ", transparent)" }} />
                <div style={{ fontSize: 22, marginBottom: 6 }}>{ic}</div>
                <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 4 }}>{lb}</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: cr }}>{vl}</div>
              </div>
            ))}
          </div>

          {/* Filtros */}
          <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
            <input placeholder="Buscar cliente…" value={buscaP} onChange={e => setBuscaP(e.target.value)}
              style={{ flex: 1, minWidth: 150, ...inp, padding: "9px 13px" }} />
            {["todos","pendente","pago","atrasado"].map(f => (
              <button key={f} onClick={() => setFiltro(f)}
                style={{ background: filtro===f?"linear-gradient(135deg,#7c3aed,#a855f7)":"transparent", border:"1px solid "+(filtro===f?"#7c3aed":"#2a1f4e"), color: filtro===f?"#fff":C.muted, borderRadius:8, padding:"8px 14px", cursor:"pointer", fontSize:12, fontWeight:700, letterSpacing:"0.03em" }}>
                {f==="todos"?"Todos":PAG[f]?.label}
              </button>
            ))}
          </div>

          {/* Lista */}
          {carregando
            ? <div style={{ textAlign:"center", padding:60, color:C.muted }}>Carregando…</div>
            : clisFiltrados.length === 0
              ? <div style={{ textAlign:"center", padding:60, color:C.muted }}><div style={{ fontSize:40, marginBottom:12 }}>📋</div><div style={{ fontWeight:600 }}>Nenhum cliente cadastrado</div><div style={{ fontSize:13, marginTop:6 }}>Clique em "+ Novo Cliente" para começar</div></div>
              : <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                {clisFiltrados.map(c => {
                  const st = PAG[c.status]||PAG.pendente;
                  const nc = contratos.filter(x => x.clienteId===c.id).length;
                  return (
                    <div key={c.id} style={{ background: C.card, border: "1px solid #2a1f4e", borderRadius: 12, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", transition: "border-color .15s" }}
                      onMouseEnter={e => e.currentTarget.style.borderColor="#7c3aed50"}
                      onMouseLeave={e => e.currentTarget.style.borderColor="#2a1f4e"}>
                      <button onClick={() => togglePago(c)}
                        style={{ width:26, height:26, borderRadius:6, border: c.status==="pago"?"2px solid #10b981":"2px solid #2a1f4e", background: c.status==="pago"?"#10b981":"transparent", cursor:"pointer", flexShrink:0, color:"#fff", fontSize:14, transition:"all .15s" }}>
                        {c.status==="pago"?"✓":""}
                      </button>
                      <div style={{ flex:1, minWidth:100 }}>
                        <div style={{ fontWeight:700, fontSize:14, letterSpacing:"0.01em" }}>{c.nome}</div>
                        {c.servico && <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{c.servico}</div>}
                        {nc>0 && <div style={{ fontSize:11, color:C.purpleL, marginTop:3 }}>📄 {nc} contrato{nc>1?"s":""}</div>}
                      </div>
                      {c.vencimento && <div style={{ fontSize:12, color:C.muted }}>📅 {dataBR(c.vencimento)}</div>}
                      <div style={{ fontWeight:800, fontSize:16, color:C.text }}>{brl(c.valor)}</div>
                      <Badge status={c.status} map={PAG} />
                      <div style={{ display:"flex", gap:6 }}>
                        <button onClick={() => abrirPag(c)} style={btnIcon}>✏️</button>
                        <button onClick={() => delPag(c.id)} style={{ ...btnIcon, color:"#ef4444" }}>🗑</button>
                      </div>
                    </div>
                  );
                })}
              </div>
          }
        </>}

        {/* ═══ CONTRATOS ═══ */}
        {aba === "con" && <>
          <div style={{ display:"flex", gap:8, marginBottom:18, alignItems:"center" }}>
            <input placeholder="Buscar título ou cliente…" value={buscaC} onChange={e => setBuscaC(e.target.value)} style={{ flex:1, ...inp, padding:"9px 13px" }} />
            <div style={{ fontSize:12, color:C.muted, whiteSpace:"nowrap", fontWeight:600 }}>{consFiltrados.length} contrato{consFiltrados.length!==1?"s":""}</div>
          </div>

          {consFiltrados.length === 0
            ? <div style={{ textAlign:"center", padding:60, color:C.muted }}><div style={{ fontSize:40, marginBottom:12 }}>📄</div><div style={{ fontWeight:600 }}>Nenhum contrato cadastrado</div><div style={{ fontSize:13, marginTop:6 }}>Clique em "+ Novo Contrato" para começar</div></div>
            : <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {consFiltrados.map(c => {
                const cl = clientes.find(x => x.id===c.clienteId);
                const st = CON[c.status]||CON.ativo;
                return (
                  <div key={c.id} style={{ background:C.card, border:"1px solid #2a1f4e", borderRadius:12, padding:"14px 18px", display:"flex", alignItems:"flex-start", gap:12, flexWrap:"wrap" }}
                    onMouseEnter={e => e.currentTarget.style.borderColor="#7c3aed50"}
                    onMouseLeave={e => e.currentTarget.style.borderColor="#2a1f4e"}>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700, fontSize:15, letterSpacing:"0.01em", marginBottom:3 }}>{c.titulo}</div>
                      {cl && <div style={{ fontSize:12, color:C.purpleL, marginBottom:6, fontWeight:600 }}>👤 {cl.nome}</div>}
                      <div style={{ display:"flex", gap:10, flexWrap:"wrap", alignItems:"center" }}>
                        {c.dataInicio && <span style={{ fontSize:11, color:C.muted }}>Início: {dataBR(c.dataInicio)}</span>}
                        {c.dataFim && <span style={{ fontSize:11, color:C.muted }}>Fim: {dataBR(c.dataFim)}</span>}
                        {c.valor && <span style={{ fontSize:11, color:"#10b981", fontWeight:800 }}>{brl(c.valor)}</span>}
                        {c.linkContrato && (
                          <a href={c.linkContrato.startsWith("http")?c.linkContrato:"https://"+c.linkContrato} target="_blank" rel="noreferrer"
                            style={{ display:"inline-flex", alignItems:"center", gap:4, background:"#7c3aed20", border:"1px solid #7c3aed50", color:C.purpleXL, borderRadius:6, padding:"2px 10px", fontSize:11, fontWeight:700, textDecoration:"none" }}>
                            📄 Abrir Contrato ↗
                          </a>
                        )}
                      </div>
                    </div>
                    <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:8 }}>
                      <Badge status={c.status} map={CON} />
                      <div style={{ display:"flex", gap:6 }}>
                        <button onClick={() => setDetId(c.id)} style={btnIcon}>👁</button>
                        <button onClick={() => abrirCon(c)} style={btnIcon}>✏️</button>
                        <button onClick={() => delCon(c.id)} style={{ ...btnIcon, color:"#ef4444" }}>🗑</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          }
        </>}
      </div>

      {/* ═══ MODAL PAGAMENTO ═══ */}
      {mPag && (
        <Overlay fechar={() => { setMPag(false); setEPagId(null); }}>
          <h2 style={{ margin:"0 0 20px", fontSize:17, fontWeight:800, letterSpacing:"0.02em" }}>{ePagId?"Editar Cliente":"Novo Cliente"}</h2>
          {[["Nome *","nome","text","Ex: João Silva"],["Serviço","servico","text","Ex: Tráfego Pago"],["Valor (R$) *","valor","number","0,00"],["Vencimento","vencimento","date",""]].map(([lb,key,tp,ph]) => (
            <Campo key={key} label={lb}><input type={tp} placeholder={ph} value={fp[key]} onChange={e => setFp(p=>({...p,[key]:e.target.value}))} style={inp} /></Campo>
          ))}
          <Campo label="Status">
            <select value={fp.status} onChange={e => setFp(p=>({...p,status:e.target.value}))} style={inp}>
              {Object.entries(PAG).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </Campo>
          <div style={{ display:"flex", gap:10, marginTop:10 }}>
            <button onClick={() => { setMPag(false); setEPagId(null); }} style={{ ...btnSecondary, flex:1 }}>Cancelar</button>
            <button onClick={salvarPag} disabled={salvPag} style={{ ...btnPrimary, flex:2 }}>{salvPag?"Salvando…":ePagId?"Salvar Alterações":"Adicionar Cliente"}</button>
          </div>
        </Overlay>
      )}

      {/* ═══ MODAL CONTRATO ═══ */}
      {mCon && (
        <Overlay fechar={() => { setMCon(false); setEConId(null); }}>
          <h2 style={{ margin:"0 0 20px", fontSize:17, fontWeight:800, letterSpacing:"0.02em" }}>{eConId?"Editar Contrato":"Novo Contrato"}</h2>
          <Campo label="Cliente">
            <select value={fc.clienteId} onChange={e => setFc(p=>({...p,clienteId:e.target.value}))} style={inp}>
              <option value="">— Nenhum —</option>
              {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </Campo>
          <Campo label="Título *"><input type="text" placeholder="Ex: Gestão de Tráfego Pago" value={fc.titulo} onChange={e => setFc(p=>({...p,titulo:e.target.value}))} style={inp} /></Campo>
          <Campo label="Descrição"><textarea placeholder="O que está incluído…" value={fc.descricao} onChange={e => setFc(p=>({...p,descricao:e.target.value}))} rows={3} style={inp} /></Campo>
          <Campo label="Valor (R$)"><input type="number" placeholder="0,00" value={fc.valor} onChange={e => setFc(p=>({...p,valor:e.target.value}))} style={inp} /></Campo>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
            <Campo label="Início"><input type="date" value={fc.dataInicio} onChange={e => setFc(p=>({...p,dataInicio:e.target.value}))} style={inp} /></Campo>
            <Campo label="Fim"><input type="date" value={fc.dataFim} onChange={e => setFc(p=>({...p,dataFim:e.target.value}))} style={inp} /></Campo>
          </div>
          <Campo label="Status">
            <select value={fc.status} onChange={e => setFc(p=>({...p,status:e.target.value}))} style={inp}>
              {Object.entries(CON).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </Campo>
          <Campo label="Link do Contrato">
            <input type="text" placeholder="https://drive.google.com/…" value={fc.linkContrato} onChange={e => setFc(p=>({...p,linkContrato:e.target.value}))} style={inp} />
          </Campo>
          <Campo label="Observações"><textarea placeholder="Cláusulas, forma de pagamento…" value={fc.observacoes} onChange={e => setFc(p=>({...p,observacoes:e.target.value}))} rows={2} style={inp} /></Campo>
          <div style={{ display:"flex", gap:10, marginTop:10 }}>
            <button onClick={() => { setMCon(false); setEConId(null); }} style={{ ...btnSecondary, flex:1 }}>Cancelar</button>
            <button onClick={salvarCon} disabled={salvCon} style={{ ...btnPrimary, flex:2 }}>{salvCon?"Salvando…":eConId?"Salvar Alterações":"Criar Contrato"}</button>
          </div>
        </Overlay>
      )}

      {/* ═══ DETALHE CONTRATO ═══ */}
      {detalhe && (
        <Overlay fechar={() => setDetId(null)}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:22 }}>
            <div>
              <div style={{ fontSize:10, color:C.purpleL, textTransform:"uppercase", letterSpacing:"0.15em", marginBottom:4, fontWeight:700 }}>Contrato</div>
              <h2 style={{ margin:0, fontSize:18, fontWeight:800 }}>{detalhe.titulo}</h2>
            </div>
            <button onClick={() => setDetId(null)} style={{ ...btnSecondary, padding:"6px 12px" }}>✕</button>
          </div>
          {(() => {
            const cl = clientes.find(x => x.id===detalhe.clienteId);
            const st = CON[detalhe.status]||CON.ativo;
            return <>
              {cl && (
                <div style={{ background:"#0d0d1a", borderRadius:10, padding:"12px 16px", marginBottom:16, display:"flex", justifyContent:"space-between", alignItems:"center", border:"1px solid #2a1f4e" }}>
                  <div>
                    <div style={{ fontSize:10, color:C.muted, textTransform:"uppercase", letterSpacing:"0.12em", marginBottom:3, fontWeight:700 }}>Cliente</div>
                    <div style={{ fontWeight:700, fontSize:15 }}>{cl.nome}</div>
                    {cl.servico && <div style={{ fontSize:12, color:C.muted }}>{cl.servico}</div>}
                  </div>
                  <Badge status={detalhe.status} map={CON} />
                </div>
              )}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:16 }}>
                {[["Valor",detalhe.valor?brl(detalhe.valor):"—"],["Início",dataBR(detalhe.dataInicio)],["Fim",dataBR(detalhe.dataFim)]].map(([l,v],i) => (
                  <div key={i} style={{ background:"#0d0d1a", borderRadius:10, padding:"12px 14px", border:"1px solid #2a1f4e" }}>
                    <div style={{ fontSize:10, color:C.muted, textTransform:"uppercase", letterSpacing:"0.12em", marginBottom:4, fontWeight:700 }}>{l}</div>
                    <div style={{ fontWeight:800, fontSize:14 }}>{v}</div>
                  </div>
                ))}
              </div>
              {detalhe.linkContrato && (
                <div style={{ background:"#0d0d1a", borderRadius:10, padding:"14px 16px", marginBottom:14, display:"flex", alignItems:"center", justifyContent:"space-between", gap:10, border:"1px solid #2a1f4e" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <span style={{ fontSize:26 }}>📄</span>
                    <div>
                      <div style={{ fontWeight:700, fontSize:14 }}>Contrato</div>
                      <div style={{ fontSize:11, color:C.muted, wordBreak:"break-all" }}>{detalhe.linkContrato.slice(0,45)}{detalhe.linkContrato.length>45?"…":""}</div>
                    </div>
                  </div>
                  <a href={detalhe.linkContrato.startsWith("http")?detalhe.linkContrato:"https://"+detalhe.linkContrato} target="_blank" rel="noreferrer"
                    style={{ ...btnPrimary, textDecoration:"none", whiteSpace:"nowrap", fontSize:12 }}>
                    Abrir ↗
                  </a>
                </div>
              )}
              {detalhe.descricao && <div style={{ marginBottom:12 }}><div style={{ fontSize:10, color:C.muted, textTransform:"uppercase", letterSpacing:"0.12em", marginBottom:6, fontWeight:700 }}>Escopo</div><div style={{ background:"#0d0d1a", borderRadius:10, padding:"12px 14px", fontSize:14, color:"#cbd5e1", lineHeight:1.7, whiteSpace:"pre-wrap", border:"1px solid #2a1f4e" }}>{detalhe.descricao}</div></div>}
              {detalhe.observacoes && <div style={{ marginBottom:12 }}><div style={{ fontSize:10, color:C.muted, textTransform:"uppercase", letterSpacing:"0.12em", marginBottom:6, fontWeight:700 }}>Observações</div><div style={{ background:"#0d0d1a", borderRadius:10, padding:"12px 14px", fontSize:14, color:"#cbd5e1", lineHeight:1.7, whiteSpace:"pre-wrap", border:"1px solid #2a1f4e" }}>{detalhe.observacoes}</div></div>}
              <div style={{ display:"flex", gap:10, marginTop:18 }}>
                <button onClick={() => { setDetId(null); abrirCon(detalhe); }} style={{ ...btnSecondary, flex:1 }}>✏️ Editar</button>
                <button onClick={() => setDetId(null)} style={{ ...btnPrimary, flex:1 }}>Fechar</button>
              </div>
            </>;
          })()}
        </Overlay>
      )}
    </div>
  );
}
