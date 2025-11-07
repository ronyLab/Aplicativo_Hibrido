/**
 * 👤 MODEL DE USUÁRIO - VERSÃO SIMPLES
 * ====================================
 * 
 * Model básico para trabalho acadêmico
 * Senha armazenada em texto plano (adicionar hash depois se necessário)
 * 
 * @author Aluno - Universidade de Vassouras
 * @version 1.0.0
 */

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    nome: {
        type: String,
        required: true,
        trim: true
    },
    sobrenome: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    telefone: {
        type: String,
        default: null
    },
    criadoEm: {
        type: Date,
        default: Date.now
    }
});

// Método para retornar nome completo
userSchema.methods.getNomeCompleto = function() {
    return `${this.nome} ${this.sobrenome}`;
};

module.exports = mongoose.model('User', userSchema);
