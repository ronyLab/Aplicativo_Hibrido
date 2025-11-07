/**
 * 📁 MODEL DE PROJETO
 * ===================
 * 
 * Schema para armazenar projetos no MongoDB
 * Um projeto agrupa várias tarefas
 */

const mongoose = require('mongoose');

const projetoSchema = new mongoose.Schema({
    nome: {
        type: String,
        required: true,
        trim: true,
        minlength: 3
    },
    descricao: {
        type: String,
        default: '',
        trim: true
    },
    cor: {
        type: String,
        default: '#3b82f6',
        match: /^#[0-9A-F]{6}$/i
    },
    status: {
        type: String,
        enum: ['planejamento', 'em_andamento', 'pausado', 'concluido'],
        default: 'planejamento'
    },
    dataInicio: {
        type: Date,
        default: null
    },
    dataFim: {
        type: Date,
        default: null
    },
    dataCriacao: {
        type: Date,
        default: Date.now
    },
    dataAtualizacao: {
        type: Date,
        default: Date.now
    }
});

// Atualiza dataAtualizacao antes de salvar
projetoSchema.pre('save', function(next) {
    this.dataAtualizacao = new Date();
    next();
});

module.exports = mongoose.model('Projeto', projetoSchema);
