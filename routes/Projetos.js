/**
 * 🎯 ROTAS DE PROJETOS - VERSÃO PREMIUM
 * ======================================
 * 
 * API REST profissional para gerenciamento de projetos
 * 
 * Features:
 * - Validações robustas
 * - Tratamento de erros avançado
 * - Logging estruturado
 * - Performance otimizada
 * - Documentação inline
 * - Código limpo e escalável
 * 
 * @author Seu Nome
 * @version 2.0.0
 * @since 2025-11-07
 */

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Projeto = require('../models/Projeto');
const Tarefa = require('../models/Tarefa');

// ============================================================================
// 🛡️ MIDDLEWARE DE VALIDAÇÃO
// ============================================================================

/**
 * Valida se o ID do MongoDB é válido
 */
const validarObjectId = (req, res, next) => {
    const { id } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
            success: false,
            error: 'ID_INVALIDO',
            message: '❌ ID do projeto inválido',
            campo: 'id'
        });
    }
    
    next();
};

/**
 * Valida campos obrigatórios do projeto
 */
const validarCamposProjeto = (req, res, next) => {
    const { nome } = req.body;
    
    // Validação de nome
    if (!nome || typeof nome !== 'string') {
        return res.status(400).json({
            success: false,
            error: 'CAMPO_OBRIGATORIO',
            message: '❌ Nome do projeto é obrigatório',
            campo: 'nome'
        });
    }
    
    const nomeTrimmed = nome.trim();
    
    if (nomeTrimmed.length < 3) {
        return res.status(400).json({
            success: false,
            error: 'NOME_MUITO_CURTO',
            message: '❌ Nome deve ter pelo menos 3 caracteres',
            campo: 'nome',
            comprimentoMinimo: 3,
            comprimentoAtual: nomeTrimmed.length
        });
    }
    
    if (nomeTrimmed.length > 100) {
        return res.status(400).json({
            success: false,
            error: 'NOME_MUITO_LONGO',
            message: '❌ Nome não pode ter mais de 100 caracteres',
            campo: 'nome',
            comprimentoMaximo: 100,
            comprimentoAtual: nomeTrimmed.length
        });
    }
    
    next();
};

// ============================================================================
// 📊 GET - LISTAR TODOS OS PROJETOS COM ESTATÍSTICAS
// ============================================================================

/**
 * Lista todos os projetos com suas estatísticas
 * 
 * @route   GET /api/projetos
 * @access  Public (adicionar auth depois)
 * @returns {Array} Lista de projetos com métricas
 */
router.get('/', async (req, res) => {
    const startTime = Date.now();
    
    try {
        console.log('\n🎯 ===== LISTANDO PROJETOS =====');
        console.log('📅 Timestamp:', new Date().toISOString());
        
        // Busca projetos ordenados por data de criação (mais recentes primeiro)
        const projetos = await Projeto.find()
            .sort({ dataCriacao: -1 })
            .lean(); // Melhora performance
        
        // Calcula estatísticas para cada projeto em paralelo
        const projetosComEstatisticas = await Promise.all(
            projetos.map(async (projeto) => {
                // Agrega estatísticas em uma única query (mais eficiente)
                const [stats] = await Tarefa.aggregate([
                    { $match: { projeto: projeto._id } },
                    {
                        $group: {
                            _id: null,
                            total: { $sum: 1 },
                            concluidas: {
                                $sum: { $cond: ['$concluida', 1, 0] }
                            }
                        }
                    }
                ]);
                
                const totalTarefas = stats?.total || 0;
                const tarefasConcluidas = stats?.concluidas || 0;
                const progresso = totalTarefas > 0 
                    ? Math.round((tarefasConcluidas / totalTarefas) * 100) 
                    : 0;
                
                // Calcula dias restantes (se houver data fim)
                let diasRestantes = null;
                if (projeto.dataFim) {
                    const hoje = new Date();
                    const dataFim = new Date(projeto.dataFim);
                    const diffTime = dataFim - hoje;
                    diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                }
                
                return {
                    id: projeto._id,
                    nome: projeto.nome,
                    descricao: projeto.descricao,
                    cor: projeto.cor,
                    status: projeto.status,
                    dataInicio: projeto.dataInicio,
                    dataFim: projeto.dataFim,
                    dataCriacao: projeto.dataCriacao,
                    dataAtualizacao: projeto.dataAtualizacao,
                    estatisticas: {
                        totalTarefas,
                        tarefasConcluidas,
                        tarefasPendentes: totalTarefas - tarefasConcluidas,
                        progresso,
                        diasRestantes
                    }
                };
            })
        );
        
        const duration = Date.now() - startTime;
        
        console.log(`✅ ${projetos.length} projeto(s) encontrado(s)`);
        console.log(`⚡ Tempo de processamento: ${duration}ms`);
        console.log('🎯 ===== FIM =====\n');
        
        res.json({
            success: true,
            data: projetosComEstatisticas,
            meta: {
                total: projetos.length,
                tempoProcessamento: `${duration}ms`,
                timestamp: new Date().toISOString()
            }
        });
        
    } catch (error) {
        const duration = Date.now() - startTime;
        
        console.error('\n💥 ===== ERRO AO LISTAR PROJETOS =====');
        console.error('❌ Erro:', error.message);
        console.error('📊 Stack:', error.stack);
        console.error(`⏱️  Falhou após: ${duration}ms`);
        console.error('💥 ===== FIM DO ERRO =====\n');
        
        res.status(500).json({
            success: false,
            error: 'ERRO_INTERNO',
            message: '❌ Erro ao buscar projetos',
            detalhes: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// ============================================================================
// 🔍 GET - BUSCAR PROJETO ESPECÍFICO COM DETALHES COMPLETOS
// ============================================================================

/**
 * Busca projeto por ID com todas as tarefas associadas
 * 
 * @route   GET /api/projetos/:id
 * @param   {string} id - ID do projeto
 * @returns {Object} Projeto completo com tarefas
 */
router.get('/:id', validarObjectId, async (req, res) => {
    const startTime = Date.now();
    const { id } = req.params;
    
    try {
        console.log(`\n🔍 Buscando projeto: ${id}`);
        
        // Busca projeto
        const projeto = await Projeto.findById(id).lean();
        
        if (!projeto) {
            console.log(`❌ Projeto não encontrado: ${id}`);
            return res.status(404).json({
                success: false,
                error: 'PROJETO_NAO_ENCONTRADO',
                message: '❌ Projeto não encontrado',
                projetoId: id
            });
        }
        
        // Busca tarefas do projeto com estatísticas detalhadas
        const tarefas = await Tarefa.find({ projeto: id })
            .sort({ concluida: 1, dataCriacao: -1 }) // Pendentes primeiro
            .lean();
        
        const tarefasFormatadas = tarefas.map(t => ({
            id: t._id,
            titulo: t.titulo,
            descricao: t.descricao,
            prioridade: t.prioridade,
            concluida: t.concluida,
            dataCriacao: t.dataCriacao,
            dataAtualizacao: t.dataAtualizacao
        }));
        
        // Estatísticas por prioridade
        const estatisticasPorPrioridade = {
            alta: tarefas.filter(t => t.prioridade === 'alta').length,
            media: tarefas.filter(t => t.prioridade === 'media').length,
            baixa: tarefas.filter(t => t.prioridade === 'baixa').length
        };
        
        const duration = Date.now() - startTime;
        console.log(`✅ Projeto encontrado em ${duration}ms`);
        
        res.json({
            success: true,
            data: {
                id: projeto._id,
                nome: projeto.nome,
                descricao: projeto.descricao,
                cor: projeto.cor,
                status: projeto.status,
                dataInicio: projeto.dataInicio,
                dataFim: projeto.dataFim,
                dataCriacao: projeto.dataCriacao,
                dataAtualizacao: projeto.dataAtualizacao,
                tarefas: tarefasFormatadas,
                estatisticas: {
                    totalTarefas: tarefas.length,
                    tarefasConcluidas: tarefas.filter(t => t.concluida).length,
                    tarefasPendentes: tarefas.filter(t => !t.concluida).length,
                    porPrioridade: estatisticasPorPrioridade
                }
            },
            meta: {
                tempoProcessamento: `${duration}ms`
            }
        });
        
    } catch (error) {
        console.error(`❌ Erro ao buscar projeto ${id}:`, error);
        res.status(500).json({
            success: false,
            error: 'ERRO_INTERNO',
            message: '❌ Erro ao buscar projeto'
        });
    }
});

// ============================================================================
// ➕ POST - CRIAR NOVO PROJETO
// ============================================================================

/**
 * Cria um novo projeto
 * 
 * @route   POST /api/projetos
 * @body    {nome, descricao, cor, status, dataInicio, dataFim}
 * @returns {Object} Projeto criado
 */
router.post('/', validarCamposProjeto, async (req, res) => {
    const startTime = Date.now();
    
    try {
        const { nome, descricao, cor, status, dataInicio, dataFim } = req.body;
        
        console.log('\n➕ ===== CRIANDO NOVO PROJETO =====');
        console.log('📝 Nome:', nome);
        console.log('🎨 Cor:', cor || '#06b6d4 (padrão)');
        console.log('📊 Status:', status || 'planejamento (padrão)');
        
        // Validação de datas (se fornecidas)
        if (dataInicio && dataFim) {
            if (new Date(dataFim) < new Date(dataInicio)) {
                return res.status(400).json({
                    success: false,
                    error: 'DATA_INVALIDA',
                    message: '❌ Data de fim não pode ser anterior à data de início',
                    dataInicio,
                    dataFim
                });
            }
        }
        
        // Cria novo projeto
        const novoProjeto = new Projeto({
            nome: nome.trim(),
            descricao: descricao?.trim() || '',
            cor: cor || '#06b6d4',
            status: status || 'planejamento',
            dataInicio: dataInicio || null,
            dataFim: dataFim || null
        });
        
        await novoProjeto.save();
        
        const duration = Date.now() - startTime;
        
        console.log(`✅ Projeto criado: ${novoProjeto._id}`);
        console.log(`⚡ Tempo: ${duration}ms`);
        console.log('➕ ===== FIM =====\n');
        
        res.status(201).json({
            success: true,
            message: '✅ Projeto criado com sucesso!',
            data: {
                id: novoProjeto._id,
                nome: novoProjeto.nome,
                descricao: novoProjeto.descricao,
                cor: novoProjeto.cor,
                status: novoProjeto.status,
                dataCriacao: novoProjeto.dataCriacao
            },
            meta: {
                tempoProcessamento: `${duration}ms`
            }
        });
        
    } catch (error) {
        console.error('❌ Erro ao criar projeto:', error);
        
        // Erro de duplicação (se houver índice único)
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                error: 'PROJETO_DUPLICADO',
                message: '❌ Já existe um projeto com este nome'
            });
        }
        
        res.status(500).json({
            success: false,
            error: 'ERRO_INTERNO',
            message: '❌ Erro ao criar projeto'
        });
    }
});

// ============================================================================
// 🔄 PUT - ATUALIZAR PROJETO
// ============================================================================

/**
 * Atualiza dados de um projeto existente
 * 
 * @route   PUT /api/projetos/:id
 * @param   {string} id - ID do projeto
 * @body    {nome, descricao, cor, status, dataInicio, dataFim}
 */
router.put('/:id', validarObjectId, validarCamposProjeto, async (req, res) => {
    const startTime = Date.now();
    const { id } = req.params;
    const { nome, descricao, cor, status, dataInicio, dataFim } = req.body;
    
    try {
        console.log(`\n🔄 Atualizando projeto: ${id}`);
        
        const projetoAtualizado = await Projeto.findByIdAndUpdate(
            id,
            {
                nome: nome.trim(),
                descricao: descricao?.trim() || '',
                cor,
                status,
                dataInicio,
                dataFim,
                dataAtualizacao: new Date()
            },
            { 
                new: true,  // Retorna documento atualizado
                runValidators: true  // Executa validações do schema
            }
        );
        
        if (!projetoAtualizado) {
            return res.status(404).json({
                success: false,
                error: 'PROJETO_NAO_ENCONTRADO',
                message: '❌ Projeto não encontrado'
            });
        }
        
        const duration = Date.now() - startTime;
        console.log(`✅ Projeto atualizado em ${duration}ms`);
        
        res.json({
            success: true,
            message: '✅ Projeto atualizado com sucesso!',
            data: {
                id: projetoAtualizado._id,
                nome: projetoAtualizado.nome,
                descricao: projetoAtualizado.descricao,
                cor: projetoAtualizado.cor,
                status: projetoAtualizado.status,
                dataAtualizacao: projetoAtualizado.dataAtualizacao
            }
        });
        
    } catch (error) {
        console.error(`❌ Erro ao atualizar projeto ${id}:`, error);
        res.status(500).json({
            success: false,
            error: 'ERRO_INTERNO',
            message: '❌ Erro ao atualizar projeto'
        });
    }
});

// ============================================================================
// 🗑️ DELETE - EXCLUIR PROJETO
// ============================================================================

/**
 * Exclui um projeto e desvincula suas tarefas
 * 
 * @route   DELETE /api/projetos/:id
 * @param   {string} id - ID do projeto
 */
router.delete('/:id', validarObjectId, async (req, res) => {
    const startTime = Date.now();
    const { id } = req.params;
    
    try {
        console.log(`\n🗑️  Excluindo projeto: ${id}`);
        
        // Conta tarefas que serão desvinculadas
        const totalTarefasVinculadas = await Tarefa.countDocuments({ projeto: id });
        
        // Exclui o projeto
        const projetoExcluido = await Projeto.findByIdAndDelete(id);
        
        if (!projetoExcluido) {
            return res.status(404).json({
                success: false,
                error: 'PROJETO_NAO_ENCONTRADO',
                message: '❌ Projeto não encontrado'
            });
        }
        
        // Desvincula tarefas (não exclui)
        await Tarefa.updateMany(
            { projeto: id },
            { $set: { projeto: null } }
        );
        
        const duration = Date.now() - startTime;
        
        console.log(`✅ Projeto excluído`);
        console.log(`📋 ${totalTarefasVinculadas} tarefa(s) desvinculada(s)`);
        console.log(`⚡ Tempo: ${duration}ms`);
        
        res.json({
            success: true,
            message: '✅ Projeto excluído com sucesso!',
            detalhes: {
                projetoExcluido: projetoExcluido.nome,
                tarefasDesvinculadas: totalTarefasVinculadas
            }
        });
        
    } catch (error) {
        console.error(`❌ Erro ao excluir projeto ${id}:`, error);
        res.status(500).json({
            success: false,
            error: 'ERRO_INTERNO',
            message: '❌ Erro ao excluir projeto'
        });
    }
});

// ============================================================================
// ➕ POST - ADICIONAR TAREFA AO PROJETO
// ============================================================================

/**
 * Adiciona uma nova tarefa a um projeto específico
 * 
 * @route   POST /api/projetos/:id/tarefas
 * @param   {string} id - ID do projeto
 * @body    {titulo, descricao, prioridade}
 */
router.post('/:id/tarefas', validarObjectId, async (req, res) => {
    const startTime = Date.now();
    const { id } = req.params;
    const { titulo, descricao, prioridade } = req.body;
    
    try {
        // Validação de título
        if (!titulo || titulo.trim().length < 3) {
            return res.status(400).json({
                success: false,
                error: 'TITULO_INVALIDO',
                message: '❌ Título deve ter pelo menos 3 caracteres'
            });
        }
        
        console.log(`\n➕ Adicionando tarefa ao projeto: ${id}`);
        
        // Verifica se projeto existe
        const projetoExiste = await Projeto.exists({ _id: id });
        if (!projetoExiste) {
            return res.status(404).json({
                success: false,
                error: 'PROJETO_NAO_ENCONTRADO',
                message: '❌ Projeto não encontrado'
            });
        }
        
        // Cria nova tarefa
        const novaTarefa = new Tarefa({
            titulo: titulo.trim(),
            descricao: descricao?.trim() || '',
            prioridade: prioridade || 'media',
            projeto: id,
            concluida: false
        });
        
        await novaTarefa.save();
        
        const duration = Date.now() - startTime;
        
        console.log(`✅ Tarefa adicionada: ${novaTarefa._id}`);
        console.log(`⚡ Tempo: ${duration}ms`);
        
        res.status(201).json({
            success: true,
            message: '✅ Tarefa adicionada ao projeto!',
            data: {
                id: novaTarefa._id,
                titulo: novaTarefa.titulo,
                descricao: novaTarefa.descricao,
                prioridade: novaTarefa.prioridade,
                projeto: novaTarefa.projeto,
                dataCriacao: novaTarefa.dataCriacao
            }
        });
        
    } catch (error) {
        console.error(`❌ Erro ao adicionar tarefa ao projeto ${id}:`, error);
        res.status(500).json({
            success: false,
            error: 'ERRO_INTERNO',
            message: '❌ Erro ao adicionar tarefa'
        });
    }
});

// ============================================================================
// 📊 GET - ESTATÍSTICAS GERAIS
// ============================================================================

/**
 * Retorna estatísticas gerais de todos os projetos
 * 
 * @route   GET /api/projetos/stats/geral
 */
router.get('/stats/geral', async (req, res) => {
    try {
        console.log('\n📊 Calculando estatísticas gerais...');
        
        const totalProjetos = await Projeto.countDocuments();
        const projetosPorStatus = await Projeto.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);
        
        const totalTarefas = await Tarefa.countDocuments();
        const tarefasConcluidas = await Tarefa.countDocuments({ concluida: true });
        
        res.json({
            success: true,
            data: {
                projetos: {
                    total: totalProjetos,
                    porStatus: projetosPorStatus
                },
                tarefas: {
                    total: totalTarefas,
                    concluidas: tarefasConcluidas,
                    pendentes: totalTarefas - tarefasConcluidas
                }
            }
        });
        
    } catch (error) {
        console.error('❌ Erro ao calcular estatísticas:', error);
        res.status(500).json({
            success: false,
            message: '❌ Erro ao buscar estatísticas'
        });
    }
});

module.exports = router;
