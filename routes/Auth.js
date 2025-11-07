/**
 * 🔐 ROTAS DE AUTENTICAÇÃO - VERSÃO SIMPLES
 * =========================================
 * 
 * Sistema básico de cadastro e login para trabalho acadêmico
 * 
 * @author Aluno - Universidade de Vassouras
 * @version 1.0.0
 */

const express = require('express');
const router = express.Router();
const User = require('../models/User');

// ============================================================================
// 📝 ROTA DE REGISTRO
// ============================================================================

router.post('/register', async (req, res) => {
    try {
        console.log('\n🔵 TENTATIVA DE REGISTRO');
        console.log('─'.repeat(40));
        
        const { nome, sobrenome, email, password, telefone } = req.body;

        // Validações básicas
        if (!nome || !sobrenome || !email || !password) {
            console.log('❌ Campos obrigatórios faltando');
            return res.status(400).json({
                success: false,
                message: 'Todos os campos obrigatórios devem ser preenchidos'
            });
        }

        // Verifica se e-mail já existe
        const emailLowerCase = email.toLowerCase().trim();
        const usuarioExistente = await User.findOne({ email: emailLowerCase });
        
        if (usuarioExistente) {
            console.log('❌ E-mail já cadastrado:', emailLowerCase);
            return res.status(400).json({
                success: false,
                message: 'Este e-mail já está cadastrado'
            });
        }

        // Cria novo usuário
        const novoUsuario = new User({
            nome: nome.trim(),
            sobrenome: sobrenome.trim(),
            email: emailLowerCase,
            password: password,  // Salva senha diretamente (sem hash)
            telefone: telefone ? telefone.trim() : null
        });

        // Salva no banco
        await novoUsuario.save();

        console.log('✅ Usuário criado com sucesso');
        console.log(`👤 ID: ${novoUsuario._id}`);
        console.log(`📧 Email: ${novoUsuario.email}`);
        console.log('─'.repeat(40));

        res.status(201).json({
            success: true,
            message: 'Conta criada com sucesso!',
            user: {
                id: novoUsuario._id,
                nome: novoUsuario.nome,
                sobrenome: novoUsuario.sobrenome,
                nomeCompleto: novoUsuario.getNomeCompleto(),
                email: novoUsuario.email,
                telefone: novoUsuario.telefone
            }
        });

    } catch (error) {
        console.error('❌ Erro no registro:', error);

        // Erro de e-mail duplicado
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'E-mail já cadastrado'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Erro ao criar conta'
        });
    }
});

// ============================================================================
// 🔐 ROTA DE LOGIN
// ============================================================================

router.post('/login', async (req, res) => {
    try {
        console.log('\n🔵 TENTATIVA DE LOGIN');
        console.log('─'.repeat(40));
        
        const { email, password } = req.body;

        // Validações
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'E-mail e senha são obrigatórios'
            });
        }

        // Busca usuário pelo e-mail
        const user = await User.findOne({ email: email.toLowerCase().trim() });
        
        if (!user) {
            console.log('❌ Usuário não encontrado:', email);
            return res.status(401).json({
                success: false,
                message: 'E-mail ou senha incorretos'
            });
        }

        // Verifica senha (comparação direta, sem hash)
        if (user.password !== password) {
            console.log('❌ Senha incorreta');
            return res.status(401).json({
                success: false,
                message: 'E-mail ou senha incorretos'
            });
        }

        console.log('✅ Login realizado com sucesso');
        console.log(`👤 Usuário: ${user.email}`);
        console.log('─'.repeat(40));

        res.json({
            success: true,
            message: 'Login realizado com sucesso!',
            user: {
                id: user._id,
                nome: user.nome,
                sobrenome: user.sobrenome,
                nomeCompleto: user.getNomeCompleto(),
                email: user.email,
                telefone: user.telefone
            }
        });

    } catch (error) {
        console.error('❌ Erro no login:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao fazer login'
        });
    }
});

// ============================================================================
// 📊 ROTA DE DEBUG (LISTAR USUÁRIOS)
// ============================================================================

router.get('/users', async (req, res) => {
    try {
        const users = await User.find({}).select('-password'); // Não mostra senhas
        
        res.json({
            success: true,
            count: users.length,
            users: users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Erro ao buscar usuários'
        });
    }
});

module.exports = router;
