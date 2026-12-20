import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import {
  AdicionalItem,
  CategoriaId,
  ITENS_CARDAPIO,
  ItemCardapio,
  ItemCarrinho,
} from './data/cardapio';
import { calcularResumoCarrinho, gerarChaveCarrinho } from './utils/pedido';
import { Header } from './components/Header';
import { HeroCarousel } from './components/HeroCarousel';
import { MenuSection } from './components/MenuSection';
import { ItemDetailModal } from './components/ItemDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { MobileCartBar } from './components/MobileCartBar';
import { Footer } from './components/Footer';

const STORAGE_KEY = 'sabor-demo-carrinho-v1';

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

export default function App() {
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

      <main className={`flex-1 ${temBarraMobile ? 'pb-20 md:pb-0' : ''}`}>
        <HeroCarousel aoVerItem={abrirItemPorId} />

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
