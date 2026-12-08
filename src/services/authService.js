import api from "./apiClient";
import { salvarFuncionarioLogado } from "../utils/sessao";
import { validarEmail } from "../utils/validadores";
import { LIMITES } from "./limitesCampos";
import { enviarComFeedback, mensagemDeErro, validarObrigatorios, validarTamanhos } from "./servicoBase";

export async function entrar({ cpf, senha }, navigate, setFeedback) {
    return enviarComFeedback({
        erroValidacao: validarObrigatorios({ CPF: cpf, senha }),
        requisicao: () => api.post("/funcionarios/login", { cpf, senha }),
        msgCarregando: "Verificando...",
        sucesso: { status: 200, msg: "Login realizado! Entrando...", rota: "/pagina-inicial" },
        erros: { 401: "CPF ou senha inválidos." },
        msgErro: "Erro na autenticação.",
        msgConexao: "Erro de conexão. Tente novamente.",
        navigate,
        setFeedback,
        aposSucesso: async (response) => {
            salvarFuncionarioLogado(response.data);
            return null;
        },
    });
}

// Apaga o cookie de sessão no back-end. Se falhar, o usuário sai da tela mesmo assim.
export async function sair() {
    try {
        await api.post("/funcionarios/logout");
    } catch (error) {
        console.error("Erro ao sair:", error);
    }
}

/* ------------------------------------------------------------------ */
/* Redefinição de senha (back: RedefinicaoSenhaController)             */
/* ------------------------------------------------------------------ */

const MSG_CONEXAO = "Erro de conexão. Tente novamente.";

// Esses fluxos rodam dentro de pop-ups, então devolvem { ok, mensagem } em vez de redirecionar.
// O pop-up mostra a mensagem dentro dele mesmo.
async function chamar(requisicao, statusSucesso, erros, msgErro) {
    try {
        const response = await requisicao();
        if (response.status === statusSucesso) return { ok: true, status: response.status };
        return { ok: false, status: response.status, mensagem: mensagemDeErro(response, erros, msgErro) };
    } catch (error) {
        console.error(error);
        return { ok: false, mensagem: MSG_CONEXAO };
    }
}

// Pede o e-mail com o link/código. O back responde 202 igual exista ou não o e-mail (não revela cadastros).
export async function solicitarRedefinicaoSenha(email) {
    const erroValidacao = validarObrigatorios({ "e-mail": email }) || (!validarEmail(email) && "Informe um e-mail válido.");
    if (erroValidacao) return { ok: false, mensagem: erroValidacao };

    return chamar(() => api.post("/funcionarios/senha/esqueci", { email: email.trim().toLowerCase() }), 202, {}, "Não foi possível solicitar a redefinição de senha.");
}

// O token é de uso único: só é consumido aqui, quando a senha nova é aceita.
export async function redefinirSenha({ token, novaSenha, confirmacao }) {
    const erroValidacao =
        validarObrigatorios({ "nova senha": novaSenha, "confirmação da senha": confirmacao }) ||
        validarTamanhos([{ rotulo: "senha", valor: novaSenha, ...LIMITES.funcionario.senha }]) ||
        (novaSenha !== confirmacao && "As senhas têm que ser iguais.");
    if (erroValidacao) return { ok: false, mensagem: erroValidacao };

    return chamar(() => api.post("/funcionarios/senha/redefinir", { token, novaSenha }), 204, {}, "Não foi possível redefinir a senha.");
}
