/**
 * AULA 1 - ROTAS DE API EXPANDIDAS
 * 
 * Este arquivo contém todas as rotas relacionadas à API REST
 * da nossa aplicação. Expandido para suportar funcionalidades completas.
 */

const express = require('express');
const router = express.Router();
const authRoutes = require('./Auth');
const tarefasRoutes = require('./Tarefas'); 
const projetosRoutes = require('./Projetos');

// Rotas de autenticação
router.use('/auth', authRoutes);

router.use('/tarefas', tarefasRoutes);

router.use('/projetos', projetosRoutes); 

// Rota de status
router.get('/status', (req, res) => {
    res.json({
        success: true,
        message: 'API funcionando',
        timestamp: new Date().toISOString()
    });
});

module.exports = router;

// Array de tarefas em memória (expandido com mais campos)
let tarefas = [
    { 
        id: 1, 
        titulo: 'Configurar ambiente', 
        descricao: 'Configurar ambiente de desenvolvimento com Node.js e Express',
        concluida: true, 
        prioridade: 'alta',
        dataCriacao: '2024-01-01',
        dataAtualizacao: null
    },
    { 
        id: 2, 
        titulo: 'Criar rotas', 
        descricao: 'Implementar sistema de rotas da aplicação',
        concluida: true, 
        prioridade: 'media',
        dataCriacao: '2024-01-02',
        dataAtualizacao: null
    },
    { 
        id: 3, 
        titulo: 'Implementar funcionalidades', 
        descricao: 'Adicionar funcionalidades principais do sistema',
        concluida: false, 
        prioridade: 'alta',
        dataCriacao: '2024-01-03',
        dataAtualizacao: null
    },
    { 
        id: 4, 
        titulo: 'Testar aplicação', 
        descricao: 'Realizar testes completos da aplicação',
        concluida: false, 
        prioridade: 'media',
        dataCriacao: '2024-01-04',
        dataAtualizacao: null
    },
    { 
        id: 5, 
        titulo: 'Documentar projeto', 
        descricao: 'Criar documentação técnica do projeto',
        concluida: false, 
        prioridade: 'baixa',
        dataCriacao: '2024-01-05',
        dataAtualizacao: null
    }
];

// Array para simular usuários em memória (com usuário de teste)


/**
 * STATUS DA API
 * =============
 * Rota: GET /api/status
 * Descrição: Retorna informações sobre o status da API
 */
router.get('/status', (req, res) => {
    console.log('📊 Verificando status da API...');
    
    const status = {
        status: 'online',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        version: process.version,
        platform: process.platform,
        port: process.env.PORT || 3000,
        totalTarefas: tarefas.length
    };
    
    res.json(status);
});

/**
 * STATUS DO BANCO DE DADOS
 * ========================
 * Rota: GET /api/database
 * Descrição: Retorna informações sobre o banco de dados
 */
router.get('/database', async (req, res) => {
    console.log('🗄️ Verificando status do banco de dados...');
    
    try {
        const { getConnectionStatus, testConnection } = require('../config/database');
        const connectionStatus = getConnectionStatus();
        const isConnected = await testConnection();
        
        const databaseStatus = {
            connection: connectionStatus,
            isConnected: isConnected,
            timestamp: new Date().toISOString()
        };
        
        res.json(databaseStatus);
    } catch (error) {
        res.status(500).json({
            error: 'Erro ao verificar banco de dados',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * TESTE POST
 * ==========
 * Rota: POST /api/test
 * Descrição: Testa requisições POST
 */
router.post('/test', (req, res) => {
    console.log('🧪 Teste POST recebido...');
    console.log('Dados recebidos:', req.body);
    
    res.json({
        message: 'Teste POST executado com sucesso!',
        receivedData: req.body,
        timestamp: new Date().toISOString()
    });
});

/**
 * LISTAR TAREFAS (EXPANDIDO)
 * ==========================
 * Rota: GET /api/tarefas
 * Descrição: Retorna lista de tarefas com filtros opcionais
 */
router.get('/tarefas', (req, res) => {
    console.log('📋 Listando tarefas...');
    
    const { status, prioridade, limite } = req.query;
    let resultado = [...tarefas];
    
    // Filtro por status (concluida/pendente)
    if (status) {
        if (status === 'concluida') {
            resultado = resultado.filter(t => t.concluida === true);
        } else if (status === 'pendente') {
            resultado = resultado.filter(t => t.concluida === false);
        }
    }
    
    // Filtro por prioridade
    if (prioridade) {
        resultado = resultado.filter(t => t.prioridade === prioridade);
    }
    
    // Limite de resultados
    if (limite && !isNaN(limite)) {
        resultado = resultado.slice(0, parseInt(limite));
    }
    
    res.json({
        success: true,
        data: resultado,
        total: resultado.length,
        filtros: { status, prioridade, limite },
        timestamp: new Date().toISOString()
    });
});

/**
 * MARCAR MÚLTIPLAS TAREFAS
 * ========================
 * Rota: PUT /api/tarefas/marcar-multiplas
 * Descrição: Marca ou desmarca múltiplas tarefas de uma vez
 * IMPORTANTE: Esta rota deve estar ANTES das rotas com :id
 */
router.put('/tarefas/marcar-multiplas', (req, res) => {
    console.log('🔄 Marcando múltiplas tarefas...');
    console.log('Dados recebidos:', req.body);
    
    const { ids, concluida } = req.body;
    
    // Validar dados
    if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({
            success: false,
            error: 'Lista de IDs é obrigatória e deve ser um array',
            timestamp: new Date().toISOString()
        });
    }
    
    if (typeof concluida !== 'boolean') {
        return res.status(400).json({
            success: false,
            error: 'Campo "concluida" deve ser true ou false',
            timestamp: new Date().toISOString()
        });
    }
    
    const tarefasAtualizadas = [];
    const tarefasNaoEncontradas = [];
    
    // Atualizar cada tarefa
    ids.forEach(id => {
        const tarefaIndex = tarefas.findIndex(t => t.id == id);
        
        if (tarefaIndex !== -1) {
            tarefas[tarefaIndex].concluida = concluida;
            tarefas[tarefaIndex].dataAtualizacao = new Date().toISOString();
            tarefasAtualizadas.push(tarefas[tarefaIndex]);
        } else {
            tarefasNaoEncontradas.push(id);
        }
    });
    
    console.log(`✅ ${tarefasAtualizadas.length} tarefas atualizadas`);
    
    res.json({
        success: true,
        message: `${tarefasAtualizadas.length} tarefa(s) atualizada(s) com sucesso!`,
        data: tarefasAtualizadas,
        total: tarefasAtualizadas.length,
        timestamp: new Date().toISOString()
    });
});

/**
 * ESTATÍSTICAS PARA DASHBOARD
 * ===========================
 * Rota: GET /api/tarefas/estatisticas
 * Descrição: Retorna estatísticas completas das tarefas
 */
router.get('/tarefas/estatisticas', (req, res) => {
    console.log('📊 Gerando estatísticas das tarefas...');
    
    const total = tarefas.length;
    const concluidas = tarefas.filter(t => t.concluida).length;
    const pendentes = total - concluidas;
    const percentualConcluidas = total > 0 ? Math.round((concluidas / total) * 100) : 0;
    
    // Estatísticas por prioridade
    const porPrioridade = {
        alta: {
            total: tarefas.filter(t => t.prioridade === 'alta').length,
            concluidas: tarefas.filter(t => t.prioridade === 'alta' && t.concluida).length
        },
        media: {
            total: tarefas.filter(t => t.prioridade === 'media').length,
            concluidas: tarefas.filter(t => t.prioridade === 'media' && t.concluida).length
        },
        baixa: {
            total: tarefas.filter(t => t.prioridade === 'baixa').length,
            concluidas: tarefas.filter(t => t.prioridade === 'baixa' && t.concluida).length
        }
    };
    
    // Últimas 5 tarefas (mais recentes)
    const ultimasCinco = tarefas
        .sort((a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao))
        .slice(0, 5);
    
    // Tarefas por status
    const tarefasConcluidas = tarefas.filter(t => t.concluida);
    const tarefasPendentes = tarefas.filter(t => !t.concluida);
    
    res.json({
        success: true,
        estatisticas: {
            resumo: {
                total,
                concluidas,
                pendentes,
                percentualConcluidas
            },
            porPrioridade,
            ultimasCinco,
            detalhes: {
                tarefasConcluidas: tarefasConcluidas.length,
                tarefasPendentes: tarefasPendentes.length,
                prioridadeAlta: porPrioridade.alta.total,
                prioridadeMedia: porPrioridade.media.total,
                prioridadeBaixa: porPrioridade.baixa.total
            }
        },
        timestamp: new Date().toISOString()
    });
});

/**
 * CRIAR TAREFA (EXPANDIDO)
 * ========================
 * Rota: POST /api/tarefas
 * Descrição: Cria uma nova tarefa com validações completas
 */
router.post('/tarefas', (req, res) => {
    console.log('➕ Criando nova tarefa...');
    console.log('Dados recebidos:', req.body);
    
    const { titulo, descricao, prioridade } = req.body;
    
    // Validações
    if (!titulo || titulo.trim().length === 0) {
        return res.status(400).json({
            success: false,
            error: 'Título é obrigatório',
            timestamp: new Date().toISOString()
        });
    }
    
    if (titulo.length < 3) {
        return res.status(400).json({
            success: false,
            error: 'Título deve ter pelo menos 3 caracteres',
            timestamp: new Date().toISOString()
        });
    }
    
    // Validar prioridade
    const prioridadesValidas = ['alta', 'media', 'baixa'];
    const prioridadeFinal = prioridadesValidas.includes(prioridade) ? prioridade : 'media';
    
    const novaTarefa = {
        id: Date.now(),
        titulo: titulo.trim(),
        descricao: descricao ? descricao.trim() : '',
        concluida: false,
        prioridade: prioridadeFinal,
        dataCriacao: new Date().toISOString().split('T')[0],
        dataAtualizacao: null
    };
    
    tarefas.push(novaTarefa);
    
    res.status(201).json({
        success: true,
        message: 'Tarefa criada com sucesso!',
        data: novaTarefa,
        timestamp: new Date().toISOString()
    });
});

/**
 * ATUALIZAR TAREFA (EXPANDIDO)
 * ============================
 * Rota: PUT /api/tarefas/:id
 * Descrição: Atualiza uma tarefa existente com validações
 */
router.put('/tarefas/:id', (req, res) => {
    console.log(`🔄 Atualizando tarefa ${req.params.id}...`);
    console.log('Dados recebidos:', req.body);
    
    const { id } = req.params;
    const { titulo, descricao, concluida, prioridade } = req.body;
    
    // Buscar tarefa
    const tarefaIndex = tarefas.findIndex(t => t.id == id);
    
    if (tarefaIndex === -1) {
        return res.status(404).json({
            success: false,
            error: 'Tarefa não encontrada',
            timestamp: new Date().toISOString()
        });
    }
    
    // Validações
    if (titulo !== undefined && (titulo.trim().length === 0 || titulo.length < 3)) {
        return res.status(400).json({
            success: false,
            error: 'Título deve ter pelo menos 3 caracteres',
            timestamp: new Date().toISOString()
        });
    }
    
    // Atualizar campos
    const tarefaAtual = tarefas[tarefaIndex];
    
    tarefas[tarefaIndex] = {
        ...tarefaAtual,
        titulo: titulo !== undefined ? titulo.trim() : tarefaAtual.titulo,
        descricao: descricao !== undefined ? descricao.trim() : tarefaAtual.descricao,
        concluida: concluida !== undefined ? concluida : tarefaAtual.concluida,
        prioridade: prioridade !== undefined ? prioridade : tarefaAtual.prioridade,
        dataAtualizacao: new Date().toISOString()
    };
    
    res.json({
        success: true,
        message: `Tarefa ${id} atualizada com sucesso!`,
        data: tarefas[tarefaIndex],
        timestamp: new Date().toISOString()
    });
});

/**
 * DELETAR TAREFA (EXPANDIDO)
 * ==========================
 * Rota: DELETE /api/tarefas/:id
 * Descrição: Deleta uma tarefa com confirmação
 */
router.delete('/tarefas/:id', (req, res) => {
    console.log(`🗑️ Deletando tarefa ${req.params.id}...`);
    
    const { id } = req.params;
    
    // Buscar tarefa
    const tarefaIndex = tarefas.findIndex(t => t.id == id);
    
    if (tarefaIndex === -1) {
        return res.status(404).json({
            success: false,
            error: 'Tarefa não encontrada',
            timestamp: new Date().toISOString()
        });
    }
    
    // Remover tarefa
    const tarefaRemovida = tarefas.splice(tarefaIndex, 1)[0];
    
    res.json({
        success: true,
        message: `Tarefa "${tarefaRemovida.titulo}" deletada com sucesso!`,
        data: tarefaRemovida,
        estatisticas: {
            totalRestante: tarefas.length,
            concluidas: tarefas.filter(t => t.concluida).length
        },
        timestamp: new Date().toISOString()
    });
});

/**
 * MARCAR MÚLTIPLAS TAREFAS COMO CONCLUÍDAS
 * ========================================
 * Rota: PUT /api/tarefas/marcar-multiplas
 * Descrição: Marca múltiplas tarefas como concluídas ou pendentes
 */
router.put('/tarefas/marcar-multiplas', (req, res) => {
    console.log('🔄 Marcando múltiplas tarefas...');
    console.log('Dados recebidos:', req.body);
    
    const { ids, concluida } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({
            success: false,
            error: 'Lista de IDs é obrigatória',
            timestamp: new Date().toISOString()
        });
    }
    
    const tarefasAtualizadas = [];
    
    ids.forEach(id => {
        const tarefaIndex = tarefas.findIndex(t => t.id == id);
        if (tarefaIndex !== -1) {
            tarefas[tarefaIndex].concluida = concluida;
            tarefas[tarefaIndex].dataAtualizacao = new Date().toISOString();
            tarefasAtualizadas.push(tarefas[tarefaIndex]);
        }
    });
    
    res.json({
        success: true,
        message: `${tarefasAtualizadas.length} tarefa(s) atualizada(s)`,
        data: tarefasAtualizadas,
        timestamp: new Date().toISOString()
    });
});
/**
 * AUTENTICAÇÃO - ROTAS DE LOGIN E CADASTRO
 * ========================================
 */

// Array para simular usuários em memória
let usuarios = [
    {
        id: 1,
        nome: 'Admin',
        sobrenome: 'Sistema',
        email: 'admin@teste.com',
        password: '123456',
        telefone: '(21) 99999-9999',
        dataCadastro: new Date().toISOString()
    },
    {
        id: 2,
        nome: 'Usuário',
        sobrenome: 'Teste',
        email: 'teste@teste.com',
        password: '123456',
        telefone: '(11) 88888-8888',
        dataCadastro: new Date().toISOString()
    }
];

/**
 * LOGIN DE USUÁRIO
 * ================
 * Rota: POST /api/auth/login
 * Descrição: Autentica um usuário
 */
router.post('/auth/login', (req, res) => {
    console.log('🔐 Tentativa de login:', req.body.email);
    
    const { email, password } = req.body;
    
    // Validações básicas
    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'E-mail e senha são obrigatórios'
        });
    }
    
    // Buscar usuário
    const usuario = usuarios.find(u => u.email === email && u.password === password);
    
    if (!usuario) {
        return res.status(401).json({
            success: false,
            message: 'E-mail ou senha incorretos'
        });
    }
    
    // Login bem-sucedido
    res.json({
        success: true,
        message: 'Login realizado com sucesso!',
        user: {
            id: usuario.id,
            nome: usuario.nome,
            sobrenome: usuario.sobrenome,
            email: usuario.email
        },
        token: 'fake-jwt-token-' + usuario.id // Em produção, use JWT real
    });
});

/**
 * CADASTRO DE USUÁRIO
 * ===================
 * Rota: POST /api/auth/register
 * Descrição: Cadastra um novo usuário
 */
router.post('/auth/register', (req, res) => {
    console.log('📝 Novo cadastro:', req.body);
    
    const { nome, sobrenome, email, password, telefone } = req.body;
    
    // Validações básicas
    if (!nome || !sobrenome || !email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Nome, sobrenome, e-mail e senha são obrigatórios'
        });
    }
    
    // Verificar se e-mail já existe
    const usuarioExiste = usuarios.find(u => u.email === email);
    if (usuarioExiste) {
        return res.status(400).json({
            success: false,
            message: 'E-mail já está em uso'
        });
    }
    
    // Validar senha
    if (password.length < 6) {
        return res.status(400).json({
            success: false,
            message: 'Senha deve ter pelo menos 6 caracteres'
        });
    }
    
    // Criar novo usuário
    const novoUsuario = {
        id: Date.now(),
        nome: nome.trim(),
        sobrenome: sobrenome.trim(),
        email: email.trim().toLowerCase(),
        password: password, // Em produção, use hash da senha
        telefone: telefone || null,
        dataCadastro: new Date().toISOString()
    };
    
    usuarios.push(novoUsuario);
    
    res.status(201).json({
        success: true,
        message: 'Usuário cadastrado com sucesso!',
        user: {
            id: novoUsuario.id,
            nome: novoUsuario.nome,
            sobrenome: novoUsuario.sobrenome,
            email: novoUsuario.email
        }
    });
});

/**
 * VERIFICAR TOKEN
 * ===============
 * Rota: GET /api/auth/verify
 * Descrição: Verifica se o token é válido
 */
router.get('/auth/verify', (req, res) => {
    const token = req.headers.authorization?.split(' ')[1]; // Bearer token
    
    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Token não fornecido'
        });
    }
    
    // Simular verificação de token
    if (token.startsWith('fake-jwt-token-')) {
        const userId = token.replace('fake-jwt-token-', '');
        const usuario = usuarios.find(u => u.id.toString() === userId);
        
        if (usuario) {
            res.json({
                success: true,
                user: {
                    id: usuario.id,
                    nome: usuario.nome,
                    sobrenome: usuario.sobrenome,
                    email: usuario.email
                }
            });
        } else {
            res.status(401).json({
                success: false,
                message: 'Token inválido'
            });
        }
    } else {
        res.status(401).json({
            success: false,
            message: 'Token inválido'
        });
    }
});

/**
 * LISTAR USUÁRIOS (APENAS PARA DESENVOLVIMENTO)
 * ============================================
 * Rota: GET /api/auth/usuarios
 * Descrição: Lista todos os usuários cadastrados (sem senhas)
 */
router.get('/auth/usuarios', (req, res) => {
    console.log('👥 Listando usuários...');
    
    const usuariosSemSenha = usuarios.map(({ password, ...usuario }) => usuario);
    
    res.json({
        success: true,
        data: usuariosSemSenha,
        total: usuariosSemSenha.length
    });
});

// Log das rotas de autenticação carregadas
console.log('🔐 Rotas de autenticação carregadas: /auth/login, /auth/register, /auth/verify');


module.exports = router;
