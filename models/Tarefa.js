/**
 * 📋 MODEL DE TAREFA - COM RELACIONAMENTO
 * ========================================
 */

const mongoose = require('mongoose');

const tarefaSchema = new mongoose.Schema({
    titulo: {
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
    prioridade: {
        type: String,
        enum: ['baixa', 'media', 'alta'],
        default: 'media'
    },
    concluida: {
        type: Boolean,
        default: false
    },
    projeto: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Projeto',
        default: null  // null = tarefa sem projeto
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

tarefaSchema.pre('save', function(next) {
    this.dataAtualizacao = new Date();
    next();
});

module.exports = mongoose.model('Tarefa', tarefaSchema);
