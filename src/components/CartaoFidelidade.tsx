import { useEffect, useState } from 'react';
import { ArrowLeft, BadgeCheck, Gift, Stamp, Wallet } from 'lucide-react';

// Trocar pela URL do Render no deploy (ex.: https://layon-fidelidade-api.onrender.com)
const FIDELIDADE_API =
  (import.meta as any).env?.VITE_FIDELIDADE_API ?? 'https://layon-fidelidade-api.onrender.com';

interface Cartao {
  codigo: string;
  loja_nome: string;
  nome: string;
  selos: number;
  meta: number;
  premio: string;
  premio_disponivel: boolean;
}

export function CartaoFidelidade({ slug, nomeLoja, corPasse }: { slug: string; nomeLoja: string; corPasse?: string }) {
  const storageKey = `fidelidade-cartao-${slug}`;
  const [cartao, setCartao] = useState<Cartao | null>(null);
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [avisoWallet, setAvisoWallet] = useState<string | null>(null);

  useEffect(() => {
    document.title = `Cartão fidelidade — ${nomeLoja}`;
    const codigo = localStorage.getItem(storageKey);
    if (!codigo) return;
    fetch(`${FIDELIDADE_API}/api/cartoes/${codigo}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setCartao(d))
      .catch(() => setErro('Não consegui carregar seu cartão agora. Tente de novo.'));
  }, [slug]);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true);
    setErro(null);
    try {
      const r = await fetch(`${FIDELIDADE_API}/api/cartoes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loja_slug: slug,
          loja_nome: nomeLoja,
          nome: nome.trim(),
          whatsapp: whatsapp.replace(/\D/g, ''),
          meta: 8,
          premio: 'Prêmio da casa na 8ª visita',
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.erro ?? 'Erro ao criar o cartão');
      localStorage.setItem(storageKey, d.codigo);
      setCartao(d);
    } catch (err: any) {
      setErro(err.message ?? 'Erro ao criar o cartão');
    } finally {
      setCarregando(false);
    }
  }

  async function adicionarCarteira() {
    if (!cartao) return;
    try {
      const r = await fetch(`${FIDELIDADE_API}/api/cartoes/${cartao.codigo}/wallet`);
      const d = await r.json();
      setAvisoWallet(d.mensagem);
    } catch {
      setAvisoWallet('Não consegui verificar a carteira agora. Seu cartão web segue valendo.');
    }
  }

  return (
    <div className="min-h-svh bg-canvas text-ink px-4 py-8">
      <div className="mx-auto max-w-[430px]">
        <a href={`/${slug}`} className="inline-flex items-center gap-2 text-[13px] font-semibold text-ink-muted">
          <ArrowLeft size={16} /> Voltar para a loja
        </a>
        <h1 className="text-3xl font-semibold mt-5">Cartão fidelidade</h1>
        <p className="text-[14px] text-ink-muted mt-2 leading-[1.6]">
          Junte selos a cada visita na {nomeLoja} e ganhe o prêmio na última.
          Sem baixar aplicativo: seu cartão fica aqui e o QR é seu código na loja.
        </p>

        {!cartao ? (
          <form onSubmit={criar} className="mt-8 space-y-4">
            <label className="block">
              <span className="text-[12px] font-semibold tracking-[0.14em] uppercase text-ink-muted">Seu nome</span>
              <input
                required value={nome} onChange={(e) => setNome(e.target.value)}
                placeholder="Como a loja te chama?"
                className="mt-2 w-full rounded-full border border-line bg-surface px-5 py-3.5 text-[15px] outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold tracking-[0.14em] uppercase text-ink-muted">Seu WhatsApp</span>
              <input
                required inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="(31) 99999-9999"
                className="mt-2 w-full rounded-full border border-line bg-surface px-5 py-3.5 text-[15px] outline-none focus:border-accent"
              />
            </label>
            {erro && <p className="text-[13px] text-red-400">{erro}</p>}
            <button
              disabled={carregando}
              className="w-full rounded-full bg-accent text-white font-bold uppercase tracking-wide py-4 disabled:opacity-60"
            >
              {carregando ? 'Criando…' : 'Entrar pro clube'}
            </button>
          </form>
        ) : (
          <>
            <div
              className="mt-8 rounded-[28px] p-6 text-white shadow-2xl"
              style={{ background: `linear-gradient(135deg, ${corPasse ?? 'var(--color-accent)'}, #111 140%)` }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-2xl uppercase leading-none">{cartao.loja_nome}</p>
                  <p className="text-[11px] font-semibold tracking-[0.22em] uppercase opacity-80 mt-2">Clube fidelidade</p>
                </div>
                <Stamp size={26} />
              </div>
              <div className="flex flex-wrap gap-2.5 mt-7">
                {Array.from({ length: cartao.meta }).map((_, i) => (
                  <span
                    key={i}
                    className={`grid size-10 place-items-center rounded-full border-2 text-[13px] font-black ${
                      i < cartao.selos ? 'bg-white text-black border-white' : 'border-white/50 text-white/70'
                    }`}
                  >
                    {i < cartao.selos ? <BadgeCheck size={18} /> : i + 1}
                  </span>
                ))}
              </div>
              <p className="mt-6 text-[13px] font-semibold">
                {cartao.premio_disponivel
                  ? '🎉 Prêmio liberado! Mostre este cartão na loja.'
                  : `${cartao.selos}/${cartao.meta} selos · faltam ${cartao.meta - cartao.selos}`}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[13px] opacity-90">
                <Gift size={15} /> {cartao.premio}
              </p>
              <div className="mt-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] opacity-80">Cliente</p>
                  <p className="font-bold">{cartao.nome}</p>
                  <p className="text-[12px] opacity-80 mt-1">{cartao.codigo}</p>
                </div>
                <img
                  src={`${FIDELIDADE_API}/api/cartoes/${cartao.codigo}/qr.png`}
                  alt={`QR do cartão ${cartao.codigo}`}
                  className="size-20 rounded-xl bg-white p-1.5"
                />
              </div>
            </div>

            <button
              onClick={adicionarCarteira}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-line bg-surface py-4 font-bold uppercase tracking-wide text-[14px]"
            >
              <Wallet size={18} /> Adicionar à carteira do celular
            </button>
            {avisoWallet && (
              <p className="mt-4 rounded-2xl border border-line bg-surface/70 p-4 text-[13px] leading-[1.6] text-ink-muted">
                {avisoWallet}
              </p>
            )}
            <p className="mt-5 text-center text-[12px] text-ink-subtle">
              Na loja, mostre o QR para carimbar sua compra.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
