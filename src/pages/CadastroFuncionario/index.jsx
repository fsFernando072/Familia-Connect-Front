import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PaginaFormulario from "../../components/PaginaFormulario/PaginaFormulario";
import Formulario from "../../components/Formulario/Formulario";
import { useFeedback } from "../../hooks/useFeedback";
import { cadastrarFuncionario } from "../../services/funcionarioService";
import { listarCargos } from "../../services/cargoService";
import { LIMITES } from "../../services/limitesCampos";
import { mascaraCpf } from "../../utils/mascaras";
import { COR_MENTA, COR_NAVY } from "../../utils/cores";

function CadastroFuncionario() {
    const navigate = useNavigate();
    const { feedback, setFeedback, fecharFeedback } = useFeedback();

    const [nome, setNome] = useState("");
    const [cpf, setCpf] = useState("");
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [senhaConfirmada, setSenhaConfirmada] = useState("");
    const [cargoId, setCargoId] = useState("");
    const [foto, setFoto] = useState("");
    const [cargos, setCargos] = useState([]);
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [mostrarConfirmacaoSenha, setMostrarConfirmacaoSenha] = useState(false);

    useEffect(() => {
        async function carregarCargos() {
            const dados = await listarCargos({ size: 100 });
            setCargos(dados?.content || []);
        }
        carregarCargos();
    }, []);

    const handleCadastrar = () => {
        cadastrarFuncionario({ nome, cpf: cpf.replace(/\D/g, ""), email, senha, senhaConfirmada, cargoId, foto }, navigate, setFeedback);
    };

    const campos = [
        {
            id: "nome",
            tipo: "texto",
            coluna: 1,
            label: "Nome do Funcionário",
            value: nome,
            onChange: (e) => setNome(e.target.value),
            maxLength: LIMITES.funcionario.nome.max,
            placeholder: "Digite o nome",
        },
        {
            id: "cpf",
            tipo: "texto",
            coluna: 1,
            label: "CPF do Funcionário",
            value: cpf,
            onChange: (e) => setCpf(mascaraCpf(e.target.value)),
            placeholder: "000.000.000-00",
        },
        {
            id: "email",
            tipo: "texto",
            coluna: 1,
            label: "E-mail do Funcionário",
            type: "email",
            value: email,
            onChange: (e) => setEmail(e.target.value),
            maxLength: LIMITES.funcionario.email.max,
            placeholder: "nome@email.com",
        },
        {
            id: "senha",
            tipo: "texto",
            coluna: 1,
            label: "Senha do Funcionário",
            type: mostrarSenha ? "text" : "password",
            value: senha,
            onChange: (e) => setSenha(e.target.value),
            maxLength: LIMITES.funcionario.senha.max,
            placeholder: "********",
            toggle: () => setMostrarSenha((v) => !v),
            mostrar: mostrarSenha,
        },
        {
            id: "senha_confirmada",
            tipo: "texto",
            coluna: 1,
            label: "Confirmar Senha",
            type: mostrarConfirmacaoSenha ? "text" : "password",
            value: senhaConfirmada,
            onChange: (e) => setSenhaConfirmada(e.target.value),
            maxLength: LIMITES.funcionario.senha.max,
            placeholder: "********",
            toggle: () => setMostrarConfirmacaoSenha((v) => !v),
            mostrar: mostrarConfirmacaoSenha,
        },
        {
            id: "cargo",
            tipo: "select-com-acao",
            coluna: 2,
            label: "Cargo do Funcionário",
            value: cargoId,
            onChange: (e) => setCargoId(e.target.value),
            opcoes: cargos,
            acao: { nome: "Criar Cargo", cor: COR_NAVY, onClick: () => navigate("/cargos/cadastro-cargo") },
        },
        {
            id: "foto",
            tipo: "imagem",
            coluna: 2,
            label: "Imagem do Funcionário",
            setImagem: setFoto,
        },
    ];

    return (
        <PaginaFormulario nomeTela="Cadastro de Funcionário" feedback={feedback} onFecharFeedback={fecharFeedback}>
            <Formulario campos={campos} colunas={2} nomeBotao="Cadastrar" corBotao={COR_MENTA} acaoBotao={handleCadastrar} alinhamentoBotao="end" />
        </PaginaFormulario>
    );
}

export default CadastroFuncionario;
