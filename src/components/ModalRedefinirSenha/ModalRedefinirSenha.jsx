import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, KeyRound, Mail, ShieldCheck, X } from "lucide-react";
import Botao from "../Botao/Botao";
import BotaoSecundario from "../BotaoSecundario/BotaoSecundario";
import CampoTexto from "../CampoTexto/CampoTexto";
import { LIMITES } from "../../services/limitesCampos";
import { redefinirSenha, solicitarRedefinicaoSenha } from "../../services/authService";
import { COR_TURQUESA } from "../../utils/cores";

export const ETAPA_EMAIL = "email";
export const ETAPA_CODIGO = "codigo";
export const ETAPA_SENHA = "senha";
export const ETAPA_SUCESSO = "sucesso";

// Segundos da tela de sucesso antes de voltar para o login.
const SEGUNDOS_REDIRECIONAMENTO = 5;

// O e-mail traz um link com ?token=XXXX. Aceita o código sozinho ou o link inteiro colado.
function extrairCodigo(texto) {
    const valor = texto.trim();
    const achado = valor.match(/[?&]token=([^&\s#]+)/);
    return achado ? decodeURIComponent(achado[1]) : valor;
}

const CABECALHOS = {
    [ETAPA_EMAIL]: { icone: Mail, titulo: "Esqueceu a senha?", texto: "Informe o e-mail cadastrado. Enviaremos um código para você redefinir a senha." },
    [ETAPA_CODIGO]: { icone: ShieldCheck, titulo: "Digite o código", texto: "Cole o código que enviamos para o seu e-mail (ou o link completo)." },
    [ETAPA_SENHA]: { icone: KeyRound, titulo: "Crie a nova senha", texto: `Use de ${LIMITES.funcionario.senha.min} a ${LIMITES.funcionario.senha.max} caracteres.` },
    [ETAPA_SUCESSO]: { icone: CheckCircle2, titulo: "Senha redefinida com sucesso!", texto: "Tudo certo! Agora é só entrar com a nova senha." },
};

// Pop-up de 3 etapas: e-mail -> código -> nova senha.
// Se a pessoa chegou pelo link do e-mail (?token=...), a tela já abre na etapa da senha.
// Via portal em document.body, como os outros modais (position: fixed).
function ModalRedefinirSenha({ aberto, etapaInicial = ETAPA_EMAIL, tokenInicial = "", emailInicial = "", onFechar, onConcluir }) {
    const [etapa, setEtapa] = useState(etapaInicial);
    const [email, setEmail] = useState(emailInicial);
    const [codigo, setCodigo] = useState(tokenInicial);
    const [novaSenha, setNovaSenha] = useState("");
    const [confirmacao, setConfirmacao] = useState("");
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [mostrarConfirmacao, setMostrarConfirmacao] = useState(false);
    const [erro, setErro] = useState("");
    const [aviso, setAviso] = useState("");
    const [carregando, setCarregando] = useState(false);
    const [segundos, setSegundos] = useState(SEGUNDOS_REDIRECIONAMENTO);

    // Contagem regressiva da tela de sucesso; ao zerar, conclui e volta para o login.
    useEffect(() => {
        if (etapa !== ETAPA_SUCESSO) return;
        if (segundos <= 0) {
            onConcluir?.();
            return;
        }
        const timer = setTimeout(() => setSegundos((s) => s - 1), 1000);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [etapa, segundos]);

    if (!aberto) return null;

    const { icone: Icone, titulo, texto } = CABECALHOS[etapa];

    const executar = async (acao) => {
        setErro("");
        setAviso("");
        setCarregando(true);
        const resultado = await acao();
        setCarregando(false);
        return resultado;
    };

    const enviarEmail = async () => {
        const r = await executar(() => solicitarRedefinicaoSenha(email));
        if (!r.ok) return setErro(r.mensagem);
        setAviso("Se o e-mail estiver cadastrado, o código foi enviado.");
        setEtapa(ETAPA_CODIGO);
    };

    const confirmarCodigo = () => {
        const limpo = extrairCodigo(codigo);
        if (!limpo) return setErro("Preencha o código recebido por e-mail.");
        setCodigo(limpo);
        setErro("");
        setEtapa(ETAPA_SENHA);
    };

    const salvarSenha = async () => {
        const r = await executar(() => redefinirSenha({ token: codigo, novaSenha, confirmacao }));
        if (r.ok) {
            setSegundos(SEGUNDOS_REDIRECIONAMENTO);
            setEtapa(ETAPA_SUCESSO);
            return;
        }
        // 400 com o formulário preenchido corretamente = código inválido/expirado/já usado.
        if (r.status === 400 && novaSenha === confirmacao && novaSenha.length >= LIMITES.funcionario.senha.min) {
            setEtapa(ETAPA_CODIGO);
            setCodigo("");
        }
        setErro(r.mensagem);
    };

    const sucesso = etapa === ETAPA_SUCESSO;
    const fechar = sucesso ? onConcluir : onFechar;

    const acaoPrincipal = { [ETAPA_EMAIL]: enviarEmail, [ETAPA_CODIGO]: confirmarCodigo, [ETAPA_SENHA]: salvarSenha, [ETAPA_SUCESSO]: () => onConcluir?.() }[etapa];
    const textoPrincipal = { [ETAPA_EMAIL]: "Enviar código", [ETAPA_CODIGO]: "Continuar", [ETAPA_SENHA]: "Redefinir senha", [ETAPA_SUCESSO]: "Ir para o login agora" }[etapa];

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cifa-navy/60 backdrop-blur-sm px-4" onClick={fechar}>
            <form
                className="relative w-full max-w-sm bg-white rounded-3xl border border-cifa-linha shadow-xl p-6 flex flex-col items-center text-center gap-4"
                onClick={(e) => e.stopPropagation()}
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!carregando) acaoPrincipal();
                }}
            >
                <button type="button" onClick={fechar} aria-label="Fechar" className="absolute top-4 right-4 text-cifa-apagado hover:text-cifa-navy cursor-pointer">
                    <X size={20} />
                </button>

                <div className="w-14 h-14 rounded-full bg-cifa-fundo border border-cifa-linha flex items-center justify-center">
                    <Icone size={28} className={sucesso ? "text-green-600" : "text-cifa-turquesa"} />
                </div>

                <div className="flex flex-col gap-1">
                    <h2 className="text-lg font-extrabold text-cifa-navy">{titulo}</h2>
                    <p className="text-sm text-cifa-apagado">{texto}</p>
                </div>

                <div className="w-full flex flex-col gap-4 text-left">
                    {etapa === ETAPA_EMAIL && <CampoTexto label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={LIMITES.funcionario.email.max} placeholder="nome@email.com" />}

                    {etapa === ETAPA_CODIGO && <CampoTexto label="Código" value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Cole o código aqui" />}

                    {etapa === ETAPA_SENHA && (
                        <>
                            <CampoTexto
                                label="Nova senha"
                                type={mostrarSenha ? "text" : "password"}
                                value={novaSenha}
                                onChange={(e) => setNovaSenha(e.target.value)}
                                maxLength={LIMITES.funcionario.senha.max}
                                placeholder="********"
                                toggle={() => setMostrarSenha((v) => !v)}
                                mostrar={mostrarSenha}
                            />
                            <CampoTexto
                                label="Confirmar nova senha"
                                type={mostrarConfirmacao ? "text" : "password"}
                                value={confirmacao}
                                onChange={(e) => setConfirmacao(e.target.value)}
                                maxLength={LIMITES.funcionario.senha.max}
                                placeholder="********"
                                toggle={() => setMostrarConfirmacao((v) => !v)}
                                mostrar={mostrarConfirmacao}
                            />
                        </>
                    )}
                </div>

                {aviso && !erro && <p className="text-sm text-green-700 w-full text-left">{aviso}</p>}
                {erro && <p className="text-sm text-red-600 w-full text-left">{erro}</p>}

                {sucesso ? (
                    <>
                        <p className="text-sm text-cifa-apagado">Redirecionando para o login em {segundos}s...</p>
                        <Botao nome={textoPrincipal} cor={COR_TURQUESA} acao={acaoPrincipal} larguraBotao="w-full" />
                    </>
                ) : (
                    <div className="flex items-center justify-center gap-3 w-full mt-2">
                        <BotaoSecundario nome="Cancelar" acao={onFechar} desabilitado={carregando} larguraBotao="flex-1" />
                        <Botao nome={carregando ? "Aguarde..." : textoPrincipal} cor={COR_TURQUESA} acao={acaoPrincipal} desabilitado={carregando} larguraBotao="flex-1" />
                    </div>
                )}

                {etapa === ETAPA_CODIGO && (
                    <button type="button" onClick={() => { setErro(""); setAviso(""); setEtapa(ETAPA_EMAIL); }} className="text-sm text-cifa-apagado hover:text-cifa-navy hover:underline cursor-pointer">
                        Não recebeu? Reenviar código
                    </button>
                )}
            </form>
        </div>,
        document.body
    );
}

export default ModalRedefinirSenha;