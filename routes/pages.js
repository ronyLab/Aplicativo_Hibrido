/**
 * ROTAS DE PÁGINAS
 */

const express = require('express');
const router = express.Router();

/**
 * PÁGINA INICIAL (PROTEGIDA)
 * ==========================
 * Rota: GET /
 * Descrição: Página principal após login (redireciona para login se não autenticado)
 */
router.get('/', (req, res) => {
    console.log('🏠 Acessando página inicial...');
    
    // Renderiza a página inicial
    res.render('index', {
        title: 'Aplicativo Híbrido - Aula 1',
        description: 'Bem-vindo ao aplicativo híbrido de gerenciamento de tarefas!',
        currentTime: new Date().toLocaleString('pt-BR'),
        version: '1.0.0'
    });
});

/**
 * PÁGINA DE LOGIN (ROTA PÚBLICA)
 * ==============================
 * Rota: GET /login
 * Descrição: Página de login - primeira página para não autenticados
 */
router.get('/login', (req, res) => {
    console.log('🔐 Acessando página de login...');
    res.render('login', {
        title: 'Login - Acesso ao Sistema',
        description: 'Faça login para acessar o gerenciador de tarefas'
    });
});
// Rota da página de projetos
router.get('/projetos', (req, res) => {
    console.log('📁 Acessando página de projetos...');
    res.render('projetos', {
        title: 'Projetos',
        description: 'Gerencie seus projetos e tarefas'
    });
});

// 
/**
 * PÁGINA DE CADASTRO
 * ==================
 * Rota: GET /cadastro
 * Descrição: Página para criar nova conta
 */
router.get('/cadastro', (req, res) => {
    console.log('📝 Acessando página de cadastro...');
    res.render('cadastro', {
        title: 'Cadastro - Criar Conta',
        description: 'Crie sua conta gratuita para usar o sistema'
    });
});

/**
 * DASHBOARD (PROTEGIDA)
 * =====================
 * Rota: GET /dashboard
 * Descrição: Página principal após login
 */
router.get('/dashboard', (req, res) => {
    console.log('📊 Acessando dashboard...');
    // Aqui você pode adicionar verificação de autenticação depois
    res.render('dashboard', {
        title: 'Dashboard - Estatísticas',
        description: 'Visualize o progresso e estatísticas das suas tarefas'
    });
});

/**
 * PÁGINA DE TAREFAS (PROTEGIDA)
 * =============================
 * Rota: GET /tarefas
 * Descrição: Gerenciador de tarefas
 */
router.get('/tarefas', (req, res) => {
    console.log('📋 Acessando página de tarefas...');
    // Aqui você pode adicionar verificação de autenticação depois
    res.render('tarefas', {
        title: 'Gerenciador de Tarefas',
        description: 'Gerencie suas tarefas de forma eficiente',
        tasks: [] // Será preenchido via API
    });
});

/**
 * PÁGINA SOBRE
 * ============
 * Rota: GET /sobre
 * Descrição: Informações sobre o sistema
 */
router.get('/sobre', (req, res) => {
    console.log('ℹ️ Acessando página sobre...');
    res.render('sobre', {
        title: 'Sobre o Sistema',
        description: 'Informações sobre o gerenciador de tarefas',
        features: [
            'Sistema de autenticação',
            'Gerenciamento de tarefas',
            'Dashboard com estatísticas',
            'Interface moderna e responsiva'
        ],
        technologies: [
            'Node.js',
            'Express.js',
            'EJS Templates',
            'HTML5/CSS3/JavaScript'
        ]
    });
});

/**
 * PÁGINA DE CONTATO
 * =================
 * Rota: GET /contato
 * Descrição: Informações de contato
 */
router.get('/contato', (req, res) => {
    console.log('📞 Acessando página de contato...');
    res.render('contato', {
        title: 'Contato',
        description: 'Entre em contato conosco',
        contactInfo: {
            email: 'suporte@exemplo.com',
            telefone: '(21) 99999-9999',
            endereco: 'Universidade de Vassouras'
        }
    });
});

/**
 * LOGOUT
 * ======
 * Rota: GET /logout
 * Descrição: Desloga o usuário e redireciona para login
 */
router.get('/logout', (req, res) => {
    console.log('🚪 Realizando logout...');
    // Aqui você pode limpar sessões/cookies depois
    res.redirect('/login');
});

/**
 * MARCAR MÚLTIPLAS TAREFAS COMO CONCLUÍDAS/PENDENTES
 * ==================================================
 * Rota: PUT /api/tarefas/marcar-multiplas
 * Descrição: Marca ou desmarca múltiplas tarefas de uma vez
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
    
    res.json({
        success: true,
        message: `${tarefasAtualizadas.length} tarefa(s) atualizada(s) com sucesso!`,
        data: {
            atualizadas: tarefasAtualizadas,
            totalAtualizadas: tarefasAtualizadas.length,
            naoEncontradas: tarefasNaoEncontradas,
            totalNaoEncontradas: tarefasNaoEncontradas.length
        },
        timestamp: new Date().toISOString()
    });
});

module.exports = router;
