import { Button } from '@/components/ui/button';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  FileSpreadsheet,
  FileUp,
  ReceiptText,
  Scale,
  Tags,
} from 'lucide-react';
import logoImg from '@/assets/logo.png';
import futuristicBg from '@/assets/futuristic-bg.jpg';

interface LandingPageProps {
  onGetStarted: () => void;
}

// Recursos reais do sistema, descritos sem promessas ou números inventados.
const features = [
  {
    icon: FileUp,
    title: 'Importação OFX sem duplicar',
    desc: 'Importe o extrato do banco e revise os lançamentos antes de confirmar. Reimportar o mesmo arquivo não duplica o que já entrou.',
  },
  {
    icon: Tags,
    title: 'Categorização organizada',
    desc: 'Classifique receitas e despesas por categoria e plano de contas, com regras que ajudam a repetir o padrão mês a mês.',
  },
  {
    icon: Scale,
    title: 'Saldos e conciliação',
    desc: 'Acompanhe o saldo de cada conta e confira o extrato com o sistema, enxergando as diferenças em vez de escondê-las.',
  },
  {
    icon: CalendarCheck2,
    title: 'Fechamento de mês',
    desc: 'Feche o período com um retrato dos saldos. Depois do fechamento, o mês fica protegido contra alterações acidentais.',
  },
  {
    icon: ReceiptText,
    title: 'Comprovantes anexados',
    desc: 'Guarde notas e comprovantes junto de cada lançamento, para encontrar o documento certo quando precisar comprovar um valor.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Relatório para o contador',
    desc: 'Gere resumos e exportações do período para compartilhar com a contabilidade sem montar planilha na mão.',
  },
];

// Fluxo principal de uso, em três passos.
const steps = [
  {
    title: 'Importe o extrato',
    desc: 'Baixe o arquivo OFX no banco e envie para o Coinonia. Você revisa tudo antes de confirmar.',
  },
  {
    title: 'Organize os lançamentos',
    desc: 'Confira categorias, anexe comprovantes e ajuste o que for necessário com a equipe.',
  },
  {
    title: 'Feche e compartilhe',
    desc: 'Confira os saldos, feche o mês e gere os relatórios para a liderança e o contador.',
  },
];

const LandingPage = ({ onGetStarted }: LandingPageProps) => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Topo fixo, com logo em tamanho compatível com a barra. */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="#inicio" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            <img src={logoImg} alt="" aria-hidden="true" className="h-10 w-10 rounded-lg object-contain" />
            <span className="text-lg font-bold tracking-tight">Coinonia</span>
          </a>
          <nav aria-label="Seções da página" className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <a href="#recursos" className="rounded-md transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Recursos</a>
            <a href="#como-funciona" className="rounded-md transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Como funciona</a>
          </nav>
          <Button onClick={onGetStarted} size="sm" className="shrink-0">
            Entrar
            <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </header>

      <main id="inicio">
        {/* Hero: proposta central à esquerda e resumo do fluxo à direita. */}
        <section className="relative overflow-hidden bg-slate-950">
          <img src={futuristicBg} alt="" aria-hidden="true" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/40" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:py-28">
            <div className="max-w-2xl space-y-6 text-center lg:text-left">
              <p className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-400/10 px-4 py-1.5 text-sm font-medium text-cyan-200">
                <Building2 className="h-4 w-4" aria-hidden="true" />
                Gestão financeira para igrejas
              </p>
              <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                As finanças da igreja, <span className="text-cyan-300">organizadas</span> sem retrabalho
              </h1>
              <p className="mx-auto max-w-xl text-base leading-relaxed text-white/85 sm:text-lg lg:mx-0">
                Importe extratos OFX sem duplicar lançamentos, categorize receitas e despesas,
                confira os saldos e feche o mês com relatórios prontos para a liderança e o contador.
              </p>
              <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row sm:justify-center lg:justify-start">
                <Button onClick={onGetStarted} size="lg" className="w-full px-8 sm:w-auto">
                  Acessar o sistema
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Button>
                <a href="#como-funciona" className="inline-flex h-11 items-center justify-center rounded-md border border-white/30 px-6 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950">
                  Ver como funciona
                </a>
              </div>
              <p className="text-sm text-white/70">
                Acesso para equipes autorizadas, com dados separados por empresa e permissões por usuário.
              </p>
            </div>

            {/* Cartão ilustrativo do fluxo, sem valores ou dados fictícios. */}
            <div className="mx-auto w-full max-w-md rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-md lg:mx-0 lg:justify-self-end">
              <h2 className="text-base font-semibold text-white">Do extrato ao fechamento</h2>
              <ul className="mt-5 space-y-4">
                {[
                  'Extrato OFX importado e revisado',
                  'Lançamentos categorizados com comprovantes',
                  'Saldos conferidos conta a conta',
                  'Mês fechado e relatório gerado',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-white/90">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 border-t border-white/15 pt-4 text-sm leading-relaxed text-white/75">
                Tudo em uma única plataforma, para a tesouraria trabalhar com menos planilhas soltas.
              </p>
            </div>
          </div>
        </section>

        {/* Recursos principais do produto. */}
        <section id="recursos" className="scroll-mt-20 border-t border-border/60 bg-card/50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Tudo que a tesouraria precisa</h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                Ferramentas pensadas para a rotina de quem cuida das contas da igreja,
                do lançamento do dia a dia à prestação de contas do mês.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <article key={feature.title} className="rounded-2xl border border-border/60 bg-card p-6 transition-shadow hover:shadow-lg">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                    <feature.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Como funciona, em três passos simples. */}
        <section id="como-funciona" className="scroll-mt-20 border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Como funciona</h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                Um fluxo direto, que acompanha o fechamento financeiro do mês.
              </p>
            </div>
            <ol className="grid gap-5 md:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title} className="rounded-2xl border border-border/60 bg-background p-6">
                  <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Chamada final para acesso ao sistema. */}
        <section className="border-t border-border/60 bg-primary text-primary-foreground">
          <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Pronto para organizar as finanças?</h2>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-primary-foreground/85">
              Acesse sua conta ou solicite acesso ao administrador da sua empresa.
            </p>
            <Button onClick={onGetStarted} size="lg" variant="secondary" className="mt-7 w-full px-8 sm:w-auto">
              Entrar agora
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 py-8">
        <div className="mx-auto max-w-6xl space-y-4 px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-3 text-sm text-muted-foreground sm:flex-row">
            <div className="flex items-center gap-2.5">
              <img src={logoImg} alt="" aria-hidden="true" className="h-8 w-8 rounded-md object-contain" />
              <span className="font-semibold text-foreground">Coinonia</span>
            </div>
            <span>© {new Date().getFullYear()} Coinonia. Todos os direitos reservados.</span>
          </div>
          <p className="mx-auto max-w-3xl text-center text-xs leading-relaxed text-muted-foreground">
            As informações financeiras inseridas no sistema são de responsabilidade do usuário.
            É proibida a reprodução total ou parcial do conteúdo sem autorização prévia.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
