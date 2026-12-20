import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import {
  AdicionalItem,
  CategoriaId,
  ITENS_CARDAPIO,
  ItemCardapio,
  ItemCarrinho,
  RESTAURANTES,
  RESTAURANTE_ATUAL,
} from './data/cardapio';
import { calcularResumoCarrinho, gerarChaveCarrinho } from './utils/pedido';
import { Header } from './components/Header';
import { HeroCarousel } from './components/HeroCarousel';
import { MenuSection } from './components/MenuSection';
import { ItemDetailModal } from './components/ItemDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { MobileCartBar } from './components/MobileCartBar';
import { Footer } from './components/Footer';
import { CartaoFidelidade } from './components/CartaoFidelidade';
// App instalado (tela inicial): abre direto no cartão da última loja visitada.
if (window.location.pathname === '/' && window.matchMedia('(display-mode: standalone)').matches) {
  const ultimo = localStorage.getItem('fidelidade-ultimo-cartao');
  if (ultimo) window.location.replace(`/${ultimo}/cartao`);
}

const STORAGE_KEY = `cardapio-carrinho-${RESTAURANTE_ATUAL?.slug ?? 'global'}-v1`;

function carregarCarrinhoSalvo(): ItemCarrinho[] {
  try {
    const bruto = localStorage.getItem(STORAGE_KEY);
    if (!bruto) return [];
    const parsed = JSON.parse(bruto);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function PaginaGlobal() {
  return (
    <div className="min-h-svh px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-[880px]">
        <p className="text-[12px] font-semibold tracking-[0.22em] uppercase opacity-60">Layon Dev · Contagem/MG</p>
        <h1 className="text-4xl sm:text-5xl font-semibold mt-3">Cardápios digitais dos restaurantes</h1>
        <p className="text-[15px] leading-[1.65] opacity-70 mt-4 max-w-[620px]">
          Cada restaurante tem seu próprio link com o cardápio dele: o cliente monta o pedido
          com adicionais e ele cai pronto no WhatsApp da casa.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-10">
          {RESTAURANTES.map((r) => (
            <a key={r.slug} href={`/${r.slug}`} className="block border border-current/20 rounded-2xl p-6 hover:opacity-80 transition-opacity">
              <p className="text-2xl font-semibold">{r.nome}</p>
              <p className="text-[13px] opacity-60 mt-1">{r.cidade}{r.demonstrativo ? ' · demonstrativo' : ''}</p>
              <p className="text-[14px] leading-[1.6] opacity-70 mt-3">{r.descricao}</p>
              <p className="text-[13px] font-semibold underline underline-offset-4 mt-4">Abrir o cardápio →</p>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

if (RESTAURANTE_ATUAL?.tema) {
  const r = document.documentElement.style;
  r.setProperty('--color-accent', RESTAURANTE_ATUAL.tema.accent);
  r.setProperty('--color-accent-hover', RESTAURANTE_ATUAL.tema.accentHover);
  r.setProperty('--color-canvas', RESTAURANTE_ATUAL.tema.canvas);
}

const ROTA_CARTAO = window.location.pathname.replace(/^\/+|\/+$/g, '').split('/')[1] === 'cartao';

export default function App() {
  if (!RESTAURANTE_ATUAL) return <PaginaGlobal />;
  if (ROTA_CARTAO) return <CartaoFidelidade slug={RESTAURANTE_ATUAL.slug} nomeLoja={RESTAURANTE_ATUAL.nome} />;
  const [itensCarrinho, setItensCarrinho] = useState<ItemCarrinho[]>(
    carregarCarrinhoSalvo
  );
  const [categoriaAtiva, setCategoriaAtiva] = useState<'todos' | CategoriaId>(
    'todos'
  );
  const [busca, setBusca] = useState('');
  const [itemSelecionado, setItemSelecionado] = useState<ItemCardapio | null>(
    null
  );
  const [carrinhoAberto, setCarrinhoAberto] = useState(false);
  const [avisoToast, setAvisoToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(itensCarrinho));
    } catch {
      // Ignora erro caso armazenamento local esteja indisponível
    }
  }, [itensCarrinho]);

  const mostrarAviso = useCallback((texto: string) => {
    setAvisoToast(texto);
  }, []);

  useEffect(() => {
    if (!avisoToast) return;
    const timer = window.setTimeout(() => setAvisoToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [avisoToast]);

  const adicionarAoCarrinho = useCallback(
    (
      item: ItemCardapio,
      quantidade: number,
      adicionais: AdicionalItem[] = [],
      observacao = ''
    ) => {
      const chave = gerarChaveCarrinho(item.id, adicionais, observacao);
      setItensCarrinho((prev) => {
        const existente = prev.find((entry) => entry.chave === chave);
        if (existente) {
          return prev.map((entry) =>
            entry.chave === chave
              ? { ...entry, quantidade: entry.quantidade + quantidade }
              : entry
          );
        }
        return [
          ...prev,
          {
            chave,
            item,
            quantidade,
            adicionais,
            observacao: observacao.trim(),
          },
        ];
      });
      mostrarAviso(
        `${quantidade}x ${item.nome} adicionado${quantidade > 1 ? 's' : ''}`
      );
    },
    [mostrarAviso]
  );

  const atualizarQuantidade = useCallback((chave: string, delta: number) => {
    setItensCarrinho((prev) =>
      prev
        .map((entry) =>
          entry.chave === chave
            ? { ...entry, quantidade: entry.quantidade + delta }
            : entry
        )
        .filter((entry) => entry.quantidade > 0)
    );
  }, []);

  const removerItem = useCallback((chave: string) => {
    setItensCarrinho((prev) => prev.filter((entry) => entry.chave !== chave));
  }, []);

  const limparCarrinho = useCallback(() => {
    setItensCarrinho([]);
  }, []);

  const abrirItemPorId = useCallback((itemId: string) => {
    const encontrado = ITENS_CARDAPIO.find((i) => i.id === itemId);
    if (encontrado) {
      setItemSelecionado(encontrado);
    }
  }, []);

  const resumo = useMemo(
    () => calcularResumoCarrinho(itensCarrinho, 'entrega'),
    [itensCarrinho]
  );

  const temBarraMobile = resumo.quantidadeTotal > 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#F9F8F6] text-[#1C1816]">
      <Header
        quantidadeItens={resumo.quantidadeTotal}
        aoAbrirCarrinho={() => setCarrinhoAberto(true)}
      />

      <div className="border-b border-line bg-surface px-4 py-2.5 text-center" role="note" aria-label="Aviso de demonstração">
        <p className="mx-auto max-w-[1100px] text-[12px] leading-[1.5] text-ink-muted">
          <span className="mr-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-white">Demonstração</span>
          Restaurante de exemplo montado pela Layon Dev para você ver como ficaria o seu — nome, cores, cardápio e preços serão trocados pelos do seu restaurante.
        </p>
      </div>

      <main className={`flex-1 ${temBarraMobile ? 'pb-20 md:pb-0' : ''}`}>
        <HeroCarousel aoVerItem={abrirItemPorId} />
        <a href={`/${RESTAURANTE_ATUAL.slug}/cartao`} className="block px-4 py-4 sm:px-6">
          <span className="mx-auto flex max-w-[1100px] items-center justify-between gap-4 rounded-3xl border border-line bg-surface p-5">
            <span>
              <span className="block text-lg font-semibold">Cartão fidelidade</span>
              <span className="text-[13px] text-ink-muted">Junte selos a cada visita e ganhe o prêmio na 8ª. Sem baixar aplicativo.</span>
            </span>
            <span className="shrink-0 rounded-full bg-accent px-5 py-2.5 text-[13px] font-bold uppercase text-white">Entrar</span>
          </span>
        </a>

        <MenuSection
          categoriaAtiva={categoriaAtiva}
          aoMudarCategoria={setCategoriaAtiva}
          busca={busca}
          aoMudarBusca={setBusca}
          aoAbrirDetalhe={setItemSelecionado}
          aoAdicionarRapido={(item) => adicionarAoCarrinho(item, 1)}
        />
      </main>

      <Footer />

      {/* Modal / bottom sheet de detalhes do item */}
      <ItemDetailModal
        item={itemSelecionado}
        aoFechar={() => setItemSelecionado(null)}
        aoConfirmar={adicionarAoCarrinho}
      />

      {/* Drawer do carrinho + checkout curto WhatsApp */}
      <CartDrawer
        aberto={carrinhoAberto}
        itens={itensCarrinho}
        aoFechar={() => setCarrinhoAberto(false)}
        aoAtualizarQuantidade={atualizarQuantidade}
        aoRemoverItem={removerItem}
        aoLimparCarrinho={limparCarrinho}
      />

      {/* Barra fixa no celular quando há itens */}
      <MobileCartBar
        quantidadeItens={resumo.quantidadeTotal}
        total={resumo.total}
        aoAbrirCarrinho={() => setCarrinhoAberto(true)}
      />

      {/* Confirmação discreta ao adicionar item */}
      {avisoToast && (
        <div
          role="status"
          aria-live="polite"
          className={`animate-fade-slide fixed left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-lg bg-[#171311] px-4 py-2.5 text-sm font-medium whitespace-nowrap text-white shadow-lg ${
            temBarraMobile ? 'bottom-20 md:bottom-6' : 'bottom-6'
          }`}
        >
          <Check className="h-4 w-4 text-[#E0B27A]" aria-hidden="true" />
          <span>{avisoToast}</span>
        </div>
      )}
    </div>
  );
}
