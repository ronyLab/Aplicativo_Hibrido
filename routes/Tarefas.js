/**
 * 📋 ROTAS DE TAREFAS
 * ===================
 * 
 * API REST completa para gerenciamento de tarefas
 */

const express = require('express');
const router = express.Router();
const Tarefa = require('../models/Tarefa');

// ============================================================================
// 📊 GET - LISTAR TODAS AS TAREFAS
// ============================================================================

router.get('/', async (req, res) => {
    try {
        console.log('📋 Buscando todas as tarefas...');
        
        const tarefas = await Tarefa.find().sort({ dataCriacao: -1 });
        
        // Converte para o formato esperado pelo frontend
        const tarefasFormatadas = tarefas.map(t => ({
            id: t._id,
            titulo: t.titulo,
            descricao: t.descricao,
            prioridade: t.prioridade,
            concluida: t.concluida,
            dataCriacao: t.dataCriacao,
            dataAtualizacao: t.dataAtualizacao
        }));

        console.log(`✅ ${tarefas.length} tarefa(s) encontrada(s)`);

        res.json({
            success: true,
            data: tarefasFormatadas,
            total: tarefas.length
        });

    } catch (error) {
        console.error('❌ Erro ao buscar tarefas:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao buscar tarefas'
        });
    }
});

// ============================================================================
// ➕ POST - CRIAR NOVA TAREFA
// ============================================================================

router.post('/', async (req, res) => {
    try {
        console.log('➕ Criando nova tarefa...');
        console.log('📝 Dados:', req.body);

        const { titulo, descricao, prioridade } = req.body;

        // Validação
        if (!titulo || titulo.trim().length < 3) {
            return res.status(400).json({
                success: false,
                message: 'Título deve ter pelo menos 3 caracteres'
            });
        }

        // Cria nova tarefa
        const novaTarefa = new Tarefa({
            titulo: titulo.trim(),
            descricao: descricao ? descricao.trim() : '',
            prioridade: prioridade || 'media',
            concluida: false
        });

        // Salva no banco
        await novaTarefa.save();

        console.log(`✅ Tarefa criada: ${novaTarefa._id}`);

        res.status(201).json({
            success: true,
            message: 'Tarefa criada com sucesso',
            data: {
                id: novaTarefa._id,
                titulo: novaTarefa.titulo,
                descricao: novaTarefa.descricao,
                prioridade: novaTarefa.prioridade,
                concluida: novaTarefa.concluida,
                dataCriacao: novaTarefa.dataCriacao
            }
        });

    } catch (error) {
        console.error('❌ Erro ao criar tarefa:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao criar tarefa'
        });
    }
});

// ============================================================================
// 🔄 PUT - ATUALIZAR TAREFA (marcar/desmarcar como concluída)
// ============================================================================

router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { concluida } = req.body;

        console.log(`🔄 Atualizando tarefa ${id}...`);

        const tarefa = await Tarefa.findByIdAndUpdate(
            id,
            { 
                concluida: concluida,
                dataAtualizacao: new Date()
            },
            { new: true }
        );

        if (!tarefa) {
            return res.status(404).json({
                success: false,
                message: 'Tarefa não encontrada'
            });
        }

        console.log(`✅ Tarefa atualizada: ${tarefa._id}`);

        res.json({
            success: true,
            message: 'Tarefa atualizada',
            data: {
                id: tarefa._id,
                titulo: tarefa.titulo,
                descricao: tarefa.descricao,
                prioridade: tarefa.prioridade,
                concluida: tarefa.concluida,
                dataAtualizacao: tarefa.dataAtualizacao
            }
        });

    } catch (error) {
        console.error('❌ Erro ao atualizar tarefa:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao atualizar tarefa'
        });
    }
});

// ============================================================================
// 🗑️ DELETE - EXCLUIR TAREFA
// ============================================================================

router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        console.log(`🗑️ Excluindo tarefa ${id}...`);

        const tarefa = await Tarefa.findByIdAndDelete(id);

        if (!tarefa) {
            return res.status(404).json({
                success: false,
                message: 'Tarefa não encontrada'
            });
        }

        console.log(`✅ Tarefa excluída: ${tarefa._id}`);

        res.json({
            success: true,
            message: 'Tarefa excluída com sucesso'
        });

    } catch (error) {
        console.error('❌ Erro ao excluir tarefa:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao excluir tarefa'
        });
    }
});

// ============================================================================
// ✅ PUT - MARCAR MÚLTIPLAS TAREFAS
// ============================================================================

router.put('/marcar-multiplas', async (req, res) => {
    try {
        const { ids, concluida } = req.body;

        console.log(`✅ Marcando ${ids.length} tarefa(s)...`);

        await Tarefa.updateMany(
            { _id: { $in: ids } },
            { 
                concluida: concluida,
                dataAtualizacao: new Date()
            }
        );

        console.log(`✅ ${ids.length} tarefa(s) atualizadas`);

        res.json({
            success: true,
            message: `${ids.length} tarefa(s) atualizadas`,
            count: ids.length
        });

    } catch (error) {
        console.error('❌ Erro ao marcar múltiplas:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao atualizar tarefas'
        });
    }
});

// ============================================================================
// 📊 GET - ESTATÍSTICAS
// ============================================================================

router.get('/stats', async (req, res) => {
    try {
        const total = await Tarefa.countDocuments();
        const concluidas = await Tarefa.countDocuments({ concluida: true });
        const pendentes = total - concluidas;

        res.json({
            success: true,
            data: {
                total,
                concluidas,
                pendentes,
                taxaConclusao: total > 0 ? Math.round((concluidas / total) * 100) : 0
            }
        });

    } catch (error) {
        console.error('❌ Erro ao buscar estatísticas:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao buscar estatísticas'
        });
    }
});

module.exports = router;
