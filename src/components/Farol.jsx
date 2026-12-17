import { useState, useEffect, useMemo } from "react";
import { X, Plus, Trash2, Check, ChevronLeft, MessageCircle, Car } from "lucide-react";
import { storageGet, storageSet } from "../firebase.js";

// ---------------------------------------------------------------
// Restauração de farol: serviços, tabela de preços e WhatsApp.
// Dados salvos no mesmo Firestore do app, em duas chaves:
//   farol_servicos  -> lista de serviços cadastrados
//   farol_precos    -> tabela de preços (editável na aba "Preços")
// ---------------------------------------------------------------

// Preços iniciais de exemplo. Ajuste na aba "Preços" do app.
const PRECOS_PADRAO = [
  { id: "vapor", nome: "Vapor de polímero", preco: "120" },
  { id: "vitrificacao", nome: "Vitrificação", preco: "150" },
  { id: "polimento-vitrificacao", nome: "Polimento + vitrificação", preco: "200" },
];

const STATUS = {
  aguardando: { label: "Aguardando", color: "#8A93A3" },
  andamento: { label: "Em andamento", color: "var(--accent, #F2B705)" },
  pronto: { label: "Pronto", color: "#2DD4BF" },
  entregue: { label: "Entregue", color: "#5A9BFF" },
};
const STATUS_ORDER = ["aguardando", "andamento", "pronto", "entregue"];

const inputStyle = {
  width: "100%",
  background: "#12161D",
  border: "1px solid #2A3140",
  color: "#F5F6F7",
  borderRadius: 8,
  padding: "10px 12px",
  fontSize: 14,
  outline: "none",
};

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function hoje() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function numero(v) {
  const n = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
function fmtBRL(v) {
  return numero(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function fmtData(key) {
  if (!key) return "";
  const [y, m, d] = key.split("-");
  return `${d}/${m}/${y}`;
}

// ---- WhatsApp ----
function foneWa(tel) {
  const d = String(tel || "").replace(/\D/g, "").replace(/^0+/, "");
  if (d.length < 10) return "";
  if (d.startsWith("55") && d.length >= 12) return d;
  return "55" + d;
}
function primeiroNome(nome) {
  return String(nome || "").trim().split(/\s+/)[0] || "";
}
function msgOrcamento(s) {
  return (
    `Olá, ${primeiroNome(s.cliente)}! Segue o orçamento do seu ${s.carro || "carro"}:\n\n` +
    `🚗 Carro: ${s.carro || "-"}\n` +
    `🔧 Serviço: Restauração de farol - ${s.tipoNome || "-"}\n` +
    `💰 Valor: ${fmtBRL(s.valor)}\n\n` +
    `Posso agendar um horário?`
  );
}
function msgPronto(s) {
  return (
    `Olá, ${primeiroNome(s.cliente)}! Os faróis do seu ${s.carro || "carro"} já estão prontos ✨\n\n` +
    `🔧 Serviço: ${s.tipoNome || "Restauração de farol"}\n` +
    `💰 Valor: ${fmtBRL(s.valor)}\n\n` +
    `Pode vir buscar quando quiser!`
  );
}
function linkWa(s) {
  const texto = s.status === "pronto" || s.status === "entregue" ? msgPronto(s) : msgOrcamento(s);
  return `https://wa.me/${foneWa(s.telefone)}?text=${encodeURIComponent(texto)}`;
}
function abrirWa(s) {
  if (!foneWa(s.telefone)) return;
  window.open(linkWa(s), "_blank");
}

function Campo({ label, children, style }) {
  return (
    <div style={style}>
      <label style={{ display: "block", fontSize: 11.5, color: "#8A93A3", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.03em" }}>{label}</label>
      {children}
    </div>
  );
}

export default function Farol({ onClose }) {
  const [aba, setAba] = useState("servicos");
  const [carregado, setCarregado] = useState(false);
  const [servicos, setServicos] = useState([]);
  const [precos, setPrecos] = useState(PRECOS_PADRAO);
  const [rascunho, setRascunho] = useState(PRECOS_PADRAO);
  const [precosSalvos, setPrecosSalvos] = useState(false);
  const [erro, setErro] = useState(null);
  const [form, setForm] = useState(null); // null = formulário fechado
  const [editandoId, setEditandoId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const s = await storageGet("farol_servicos");
        if (s) setServicos(JSON.parse(s));
        const p = await storageGet("farol_precos");
        if (p) {
          const lista = JSON.parse(p);
          if (Array.isArray(lista) && lista.length) {
            setPrecos(lista);
            setRascunho(lista);
          }
        }
      } catch (e) {
        console.error(e);
        setErro("Não foi possível carregar os dados do farol.");
      }
      setCarregado(true);
    })();
  }, []);

  async function salvarServicos(lista) {
    setServicos(lista);
    try {
      await storageSet("farol_servicos", JSON.stringify(lista));
      setErro(null);
    } catch (e) {
      setErro("Não foi possível salvar. Verifique a internet e tente de novo.");
    }
  }

  async function salvarPrecos() {
    const lista = rascunho
      .map((p) => ({ id: p.id || uid(), nome: String(p.nome || "").trim(), preco: String(p.preco ?? "").trim() }))
      .filter((p) => p.nome);
    if (lista.length === 0) return;
    setPrecos(lista);
    setRascunho(lista);
    try {
      await storageSet("farol_precos", JSON.stringify(lista));
      setErro(null);
      setPrecosSalvos(true);
      setTimeout(() => setPrecosSalvos(false), 2000);
    } catch (e) {
      setErro("Não foi possível salvar a tabela de preços.");
    }
  }

  function novo() {
    const p = precos[0];
    setForm({ cliente: "", telefone: "", carro: "", tipoId: p ? p.id : "", tipoNome: p ? p.nome : "", valor: p ? p.preco : "", data: hoje(), status: "aguardando", obs: "" });
    setEditandoId(null);
  }
  function abrir(s) {
    setForm({ ...s });
    setEditandoId(s.id);
  }
  function escolherTipo(id) {
    const p = precos.find((x) => x.id === id);
    if (!p) return;
    setForm({ ...form, tipoId: p.id, tipoNome: p.nome, valor: p.preco });
  }
  function salvar(enviar) {
    if (!form.cliente.trim()) return;
    const item = { ...form, id: editandoId || uid() };
    if (enviar) abrirWa(item);
    const lista = editandoId ? servicos.map((s) => (s.id === editandoId ? item : s)) : [...servicos, item];
    salvarServicos(lista);
    setForm(null);
  }
  function excluir(id) {
    salvarServicos(servicos.filter((s) => s.id !== id));
  }
  function proximoStatus(s) {
    const prox = STATUS_ORDER[(STATUS_ORDER.indexOf(s.status) + 1) % STATUS_ORDER.length];
    salvarServicos(servicos.map((x) => (x.id === s.id ? { ...x, status: prox } : x)));
  }

  const ordenados = useMemo(
    () => [...servicos].sort((a, b) => (b.data || "").localeCompare(a.data || "")),
    [servicos]
  );
  const totalPendente = useMemo(
    () => servicos.filter((s) => s.status !== "entregue").reduce((t, s) => t + numero(s.valor), 0),
    [servicos]
  );

  const podeEnviar = !!foneWa(form && form.telefone);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#14181F", color: "#F5F6F7", zIndex: 60, overflowY: "auto", fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif" }}>
      <header style={{ padding: "16px 20px", borderBottom: "1px solid #262D3A", position: "sticky", top: 0, background: "#14181Fee", backdropFilter: "blur(8px)", zIndex: 5 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, maxWidth: 960, margin: "0 auto" }}>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#8A93A3", display: "flex", padding: 0 }}>
            <ChevronLeft size={22} />
          </button>
          <Car size={20} color="var(--accent, #F2B705)" />
          <div style={{ fontSize: 16, fontWeight: 700, flex: 1 }}>Restauração de farol</div>
          {totalPendente > 0 && (
            <div title="A receber (ainda não entregues)" style={{ fontSize: 12.5, color: "#2DD4BF", fontWeight: 700, background: "#2DD4BF15", border: "1px solid #2DD4BF33", borderRadius: 8, padding: "6px 10px" }}>
              {fmtBRL(totalPendente)}
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 8, maxWidth: 960, margin: "12px auto 0" }}>
          {[["servicos", "Serviços"], ["precos", "Preços"]].map(([id, nome]) => (
            <button
              key={id}
              onClick={() => setAba(id)}
              style={{ flex: 1, padding: "9px 12px", borderRadius: 8, fontSize: 13.5, fontWeight: 600, background: aba === id ? "var(--accent, #F2B705)" : "#1E242E", color: aba === id ? "#14181F" : "#C9D0DB", border: "1px solid " + (aba === id ? "transparent" : "#2A3140") }}
            >
              {nome}
            </button>
          ))}
        </div>
      </header>

      <main style={{ maxWidth: 960, margin: "0 auto", padding: "18px 20px 110px" }}>
        {erro && (
          <div style={{ background: "#E85D4E22", border: "1px solid #E85D4E55", color: "#F5A99E", padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 14 }}>{erro}</div>
        )}
        {!carregado && <div style={{ fontSize: 13, color: "#8A93A3" }}>Carregando...</div>}

        {carregado && aba === "servicos" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {ordenados.length === 0 && (
              <div style={{ textAlign: "center", color: "#8A93A3", fontSize: 13.5, padding: "40px 10px" }}>
                Nenhum serviço ainda. Toque no + para cadastrar o primeiro.
              </div>
            )}
            {ordenados.map((s) => {
              const st = STATUS[s.status] || STATUS.aguardando;
              return (
                <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 12, background: "#1A202B", border: "1px solid #232A36", borderRadius: 12, padding: "12px 14px" }}>
                  <button onClick={() => proximoStatus(s)} title={st.label} style={{ flexShrink: 0, width: 14, height: 14, borderRadius: "50%", background: st.color, border: "2px solid #10141B" }} />
                  <div style={{ flex: 1, minWidth: 0, cursor: "pointer" }} onClick={() => abrir(s)}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 14, fontWeight: 600 }}>{s.cliente}</span>
                      <span style={{ fontSize: 12, color: "#8A93A3" }}>{s.carro}</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: "#8A93A3", marginTop: 3 }}>
                      {s.tipoNome} · {fmtData(s.data)}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3, flexShrink: 0 }}>
                    <span style={{ fontSize: 10.5, color: st.color, fontWeight: 700, letterSpacing: "0.03em", textTransform: "uppercase" }}>{st.label}</span>
                    <span style={{ fontSize: 12.5, color: "#C9D0DB", fontWeight: 600 }}>{fmtBRL(s.valor)}</span>
                  </div>
                  {foneWa(s.telefone) && (
                    <button onClick={() => abrirWa(s)} title="Enviar no WhatsApp" style={{ flexShrink: 0, background: "#25D36622", border: "1px solid #25D36655", color: "#25D366", borderRadius: 8, padding: 7, display: "flex" }}>
                      <MessageCircle size={16} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {carregado && aba === "precos" && (
          <div>
            <div style={{ fontSize: 12.5, color: "#8A93A3", marginBottom: 14 }}>
              Edite os nomes e os preços. Ao escolher o tipo num serviço, o valor já vem desta tabela (e você ainda pode ajustar).
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {rascunho.map((p, i) => (
                <div key={p.id || i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    value={p.nome}
                    onChange={(e) => setRascunho(rascunho.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))}
                    placeholder="Tipo de restauração"
                    style={{ ...inputStyle, flex: 1 }}
                  />
                  <input
                    value={p.preco}
                    onChange={(e) => setRascunho(rascunho.map((x, j) => (j === i ? { ...x, preco: e.target.value } : x)))}
                    placeholder="0,00"
                    inputMode="decimal"
                    style={{ ...inputStyle, width: 96, flex: "none" }}
                  />
                  <button onClick={() => setRascunho(rascunho.filter((_, j) => j !== i))} style={{ background: "none", border: "none", color: "#5A6472", padding: 4 }}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={() => setRascunho([...rascunho, { id: uid(), nome: "", preco: "" }])}
              style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 6, background: "#1E242E", border: "1px dashed #2A3140", color: "#C9D0DB", borderRadius: 10, padding: "10px 14px", fontSize: 13.5, width: "100%", justifyContent: "center" }}
            >
              <Plus size={15} /> Adicionar tipo
            </button>
            <button
              onClick={salvarPrecos}
              style={{ marginTop: 14, width: "100%", background: "var(--accent, #F2B705)", border: "none", color: "#14181F", borderRadius: 10, padding: "12px 16px", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <Check size={16} /> {precosSalvos ? "Tabela salva!" : "Salvar tabela de preços"}
            </button>
          </div>
        )}
      </main>

      {aba === "servicos" && (
        <button
          onClick={novo}
          style={{ position: "fixed", bottom: 24, right: 24, width: 54, height: 54, borderRadius: "50%", background: "var(--accent, #F2B705)", border: "none", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 20px var(--accent-66, #F2B70566)" }}
        >
          <Plus size={24} color="#14181F" strokeWidth={2.5} />
        </button>
      )}

      {form && (
        <div style={{ position: "fixed", inset: 0, background: "#000a", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 70 }} onClick={() => setForm(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#1A202B", borderRadius: "16px 16px 0 0", width: "100%", maxWidth: 520, maxHeight: "92vh", overflowY: "auto", border: "1px solid #262D3A", borderBottom: "none" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid #232A36", position: "sticky", top: 0, background: "#1A202B" }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{editandoId ? "Editar serviço" : "Novo serviço"}</div>
              <button onClick={() => setForm(null)} style={{ background: "none", border: "none", color: "#8A93A3" }}><X size={20} /></button>
            </div>
            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
              <Campo label="Cliente">
                <input value={form.cliente} onChange={(e) => setForm({ ...form, cliente: e.target.value })} placeholder="Nome do cliente" style={inputStyle} />
              </Campo>
              <Campo label="WhatsApp">
                <input value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} placeholder="(27) 9xxxx-xxxx" inputMode="tel" style={inputStyle} />
              </Campo>
              <Campo label="Modelo do carro">
                <input value={form.carro} onChange={(e) => setForm({ ...form, carro: e.target.value })} placeholder="Ex: Gol G5 2012" style={inputStyle} />
              </Campo>
              <Campo label="Tipo de restauração">
                <select value={form.tipoId} onChange={(e) => escolherTipo(e.target.value)} style={inputStyle}>
                  {precos.map((p) => (
                    <option key={p.id} value={p.id}>{p.nome} — {fmtBRL(p.preco)}</option>
                  ))}
                  {!precos.some((p) => p.id === form.tipoId) && form.tipoNome && <option value={form.tipoId}>{form.tipoNome}</option>}
                </select>
              </Campo>
              <div style={{ display: "flex", gap: 12 }}>
                <Campo label="Valor (R$)" style={{ flex: 1 }}>
                  <input value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} placeholder="0,00" inputMode="decimal" style={inputStyle} />
                </Campo>
                <Campo label="Data" style={{ flex: 1 }}>
                  <input type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} style={inputStyle} />
                </Campo>
              </div>
              <Campo label="Status">
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} style={inputStyle}>
                  {STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
                </select>
              </Campo>
              <Campo label="Observações">
                <textarea value={form.obs} onChange={(e) => setForm({ ...form, obs: e.target.value })} rows={3} placeholder="Ex: farol muito amarelado, lado esquerdo trincado" style={{ ...inputStyle, resize: "vertical" }} />
              </Campo>

              <button
                onClick={() => salvar(true)}
                disabled={!form.cliente.trim() || !podeEnviar}
                style={{ background: form.cliente.trim() && podeEnviar ? "#25D366" : "#3A4150", border: "none", color: "#06210F", borderRadius: 10, padding: "13px 16px", fontSize: 14.5, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
              >
                <MessageCircle size={18} /> {form.status === "pronto" || form.status === "entregue" ? "Salvar e avisar que está pronto" : "Salvar e enviar orçamento"}
              </button>
              <div style={{ display: "flex", gap: 10 }}>
                {editandoId && (
                  <button onClick={() => { excluir(editandoId); setForm(null); }} style={{ background: "#1E242E", border: "1px solid #E85D4E55", color: "#E85D4E", borderRadius: 10, padding: "12px 16px", fontSize: 14, fontWeight: 600 }}>
                    Excluir
                  </button>
                )}
                <button
                  onClick={() => salvar(false)}
                  disabled={!form.cliente.trim()}
                  style={{ flex: 1, background: form.cliente.trim() ? "var(--accent, #F2B705)" : "#3A4150", border: "none", color: "#14181F", borderRadius: 10, padding: "12px 16px", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                >
                  <Check size={16} /> {editandoId ? "Salvar alterações" : "Só salvar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
