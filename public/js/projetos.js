
        // =================================================================
        // CONFIGURAÇÕES E ESTADO GLOBAL
        // =================================================================
        
        const AppState = {
            projetos: [],
            projetoEditando: null,
            filtroAtivo: 'todos',
            carregando: false
        };

        // =================================================================
        // UTILITÁRIOS
        // =================================================================
        
        const Utils = {
            showToast(message, type = 'success') {
                const toast = document.createElement('div');
                toast.className = `toast ${type}`;
                toast.innerHTML = `
                    <span class="toast-icon">${type === 'success' ? '✅' : '❌'}</span>
                    <span class="toast-message">${message}</span>
                `;
                document.body.appendChild(toast);
                
                setTimeout(() => {
                    toast.style.animation = 'slideOut 0.3s ease';
                    setTimeout(() => toast.remove(), 300);
                }, 3000);
            },

            formatarData(data) {
                if (!data) return 'Não definida';
                return new Date(data).toLocaleDateString('pt-BR');
            },

            formatarStatus(status) {
                const statusMap = {
                    'planejamento': { icon: '📝', text: 'Planejamento' },
                    'em_andamento': { icon: '🚀', text: 'Em Andamento' },
                    'pausado': { icon: '⏸️', text: 'Pausado' },
                    'concluido': { icon: '✅', text: 'Concluído' }
                };
                const s = statusMap[status] || { icon: '❓', text: status };
                return `${s.icon} ${s.text}`;
            },

            calcularDiasRestantes(dataFim) {
                if (!dataFim) return null;
                const hoje = new Date();
                const fim = new Date(dataFim);
                const diff = fim - hoje;
                return Math.ceil(diff / (1000 * 60 * 60 * 24));
            }
        };

        // =================================================================
        // INICIALIZAÇÃO
        // =================================================================
        
        document.addEventListener('DOMContentLoaded', () => {
            console.log('🚀 Aplicação iniciada');
            inicializarApp();
        });

        async function inicializarApp() {
            try {
                await carregarProjetos();
                configurarFormularios();
                configurarAtalhosTeclado();
            } catch (error) {
                console.error('❌ Erro na inicialização:', error);
                Utils.showToast('Erro ao iniciar aplicação', 'error');
            }
        }

        // =================================================================
        // CARREGAMENTO DE DADOS
        // =================================================================
        
        async function carregarProjetos() {
            if (AppState.carregando) return;
            
            AppState.carregando = true;
            const container = document.getElementById('projetos-container');
            
            try {
                const response = await fetch('/api/projetos');
                
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                
                const data = await response.json();
                
                if (data.success) {
                    AppState.projetos = data.data;
                    renderizarProjetos();
                    atualizarEstatisticas();
                    Utils.showToast(`${data.data.length} projeto(s) carregado(s)`, 'success');
                } else {
                    throw new Error(data.message);
                }
                
            } catch (error) {
                console.error('❌ Erro ao carregar projetos:', error);
                container.innerHTML = `
                    <div class="error-state">
                        <div class="error-icon">⚠️</div>
                        <h3>Erro ao Carregar Projetos</h3>
                        <p>${error.message}</p>
                        <button class="btn-primary" onclick="carregarProjetos()">
                            🔄 Tentar Novamente
                        </button>
                    </div>
                `;
                Utils.showToast('Erro ao carregar projetos', 'error');
            } finally {
                AppState.carregando = false;
            }
        }

        // =================================================================
        // RENDERIZAÇÃO
        // =================================================================
        
        function renderizarProjetos() {
            const container = document.getElementById('projetos-container');
            const projetosFiltrados = filtrarProjetosAtivo();
            
            if (projetosFiltrados.length === 0) {
                container.innerHTML = renderizarEstadoVazio();
                return;
            }

            container.innerHTML = `
                <div class="projetos-grid">
                    ${projetosFiltrados.map(renderizarProjetoCard).join('')}
                </div>
            `;
        }

        function renderizarProjetoCard(projeto) {
            const stats = projeto.estatisticas || {};
            const diasRestantes = Utils.calcularDiasRestantes(projeto.dataFim);
            
            return `
                <article class="projeto-card" data-projeto-id="${projeto.id}" style="--projeto-cor: ${projeto.cor}">
                    <div class="projeto-header">
                        <div class="projeto-badge" style="background: ${projeto.cor}15; color: ${projeto.cor};">
                            ${Utils.formatarStatus(projeto.status)}
                        </div>
                        <div class="projeto-actions">
                            <button class="btn-icon" onclick="verDetalhes('${projeto.id}')" 
                                    title="Ver detalhes" aria-label="Ver detalhes">
                                👁️
                            </button>
                            <button class="btn-icon" onclick="editarProjeto('${projeto.id}')" 
                                    title="Editar" aria-label="Editar">
                                ✏️
                            </button>
                            <button class="btn-icon btn-danger-icon" 
                                    onclick="excluirProjeto('${projeto.id}', '${projeto.nome}')" 
                                    title="Excluir" aria-label="Excluir">
                                🗑️
                            </button>
                        </div>
                    </div>

                    <div class="projeto-content">
                        <h3 class="projeto-nome">${projeto.nome}</h3>
                        <p class="projeto-descricao">${projeto.descricao || 'Sem descrição'}</p>
                    </div>

                    <div class="projeto-stats-mini">
                        <div class="stat-mini">
                            <span class="stat-icon">📋</span>
                            <span class="stat-text">${stats.totalTarefas || 0} tarefas</span>
                        </div>
                        <div class="stat-mini">
                            <span class="stat-icon">✅</span>
                            <span class="stat-text">${stats.tarefasConcluidas || 0} concluídas</span>
                        </div>
                        ${diasRestantes !== null ? `
                            <div class="stat-mini ${diasRestantes < 0 ? 'text-danger' : ''}">
                                <span class="stat-icon">📅</span>
                                <span class="stat-text">${Math.abs(diasRestantes)} dia(s) ${diasRestantes < 0 ? 'atrasado' : 'restantes'}</span>
                            </div>
                        ` : ''}
                    </div>

                    <div class="projeto-progress">
                        <div class="progress-info">
                            <span class="progress-label">Progresso</span>
                            <span class="progress-value">${stats.progresso || 0}%</span>
                        </div>
                        <div class="progress-bar-container">
                            <div class="progress-bar-fill" style="width: ${stats.progresso || 0}%; background: ${projeto.cor};"></div>
                        </div>
                    </div>

                    <button class="projeto-view-details" onclick="verDetalhes('${projeto.id}')">
                        Ver Detalhes →
                    </button>
                </article>
            `;
        }

        function renderizarEstadoVazio() {
            return `
                <div class="empty-state-premium">
                    <div class="empty-icon">🎯</div>
                    <h3>Nenhum Projeto Encontrado</h3>
                    <p>Comece criando seu primeiro projeto para organizar suas tarefas</p>
                    <button class="btn-primary btn-large" onclick="abrirModalNovoProjeto()">
                        <span class="btn-icon">➕</span>
                        <span class="btn-text">Criar Primeiro Projeto</span>
                    </button>
                </div>
            `;
        }

        // Continua na próxima parte...
        
        // =================================================================
        // FILTROS
        // =================================================================
        
        function filtrarProjetos(filtro) {
            AppState.filtroAtivo = filtro;
            
            // Atualiza botões
            document.querySelectorAll('.filter-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.filter === filtro);
            });
            
            renderizarProjetos();
        }

        function filtrarProjetosAtivo() {
            if (AppState.filtroAtivo === 'todos') {
                return AppState.projetos;
            }
            return AppState.projetos.filter(p => p.status === AppState.filtroAtivo);
        }

        // =================================================================
        // ESTATÍSTICAS
        // =================================================================
        
        function atualizarEstatisticas() {
            const total = AppState.projetos.length;
            const ativos = AppState.projetos.filter(p => p.status === 'em_andamento').length;
            const concluidos = AppState.projetos.filter(p => p.status === 'concluido').length;
            const totalTarefas = AppState.projetos.reduce((sum, p) => 
                sum + (p.estatisticas?.totalTarefas || 0), 0
            );

            document.getElementById('total-projetos').textContent = total;
            document.getElementById('projetos-ativos').textContent = ativos;
            document.getElementById('projetos-concluidos').textContent = concluidos;
            document.getElementById('total-tarefas-projetos').textContent = totalTarefas;
        }

        // =================================================================
        // MODAIS - Continua abaixo...
        // =================================================================
        
        function abrirModalNovoProjeto() {
            AppState.projetoEditando = null;
            document.getElementById('modal-title').textContent = '➕ Novo Projeto';
            document.getElementById('form-projeto').reset();
            document.getElementById('projeto-id').value = '';
            document.getElementById('projeto-cor').value = '#06b6d4';
            
            document.querySelectorAll('.color-option').forEach(opt => opt.classList.remove('selected'));
            document.querySelector('.color-option[data-color="#06b6d4"]')?.classList.add('selected');
            
            document.getElementById('modal-projeto').classList.add('active');
            document.getElementById('projeto-nome').focus();
        }

        function fecharModal() {
            document.getElementById('modal-projeto').classList.remove('active');
            AppState.projetoEditando = null;
        }

        function fecharModalDetalhes() {
            document.getElementById('modal-detalhes').classList.remove('active');
        }

        // =================================================================
        // EDIÇÃO DE PROJETOS
        // =================================================================
        
        async function editarProjeto(id) {
            if (AppState.carregando) return;
            
            try {
                const response = await fetch(`/api/projetos/${id}`);
                
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                
                const data = await response.json();
                
                if (data.success) {
                    AppState.projetoEditando = data.data;
                    preencherFormularioProjeto(data.data);
                    document.getElementById('modal-projeto').classList.add('active');
                } else {
                    Utils.showToast('Projeto não encontrado', 'error');
                }
            } catch (error) {
                console.error('❌ Erro ao carregar projeto:', error);
                Utils.showToast('Erro ao carregar projeto para edição', 'error');
            }
        }

        function preencherFormularioProjeto(projeto) {
            document.getElementById('modal-title').textContent = '✏️ Editar Projeto';
            document.getElementById('projeto-id').value = projeto.id;
            document.getElementById('projeto-nome').value = projeto.nome;
            document.getElementById('projeto-descricao').value = projeto.descricao || '';
            document.getElementById('projeto-status').value = projeto.status;
            document.getElementById('projeto-cor').value = projeto.cor;
            
            if (projeto.dataInicio) {
                document.getElementById('projeto-data-inicio').value = 
                    projeto.dataInicio.split('T')[0];
            }
            if (projeto.dataFim) {
                document.getElementById('projeto-data-fim').value = 
                    projeto.dataFim.split('T')[0];
            }
            
            document.querySelectorAll('.color-option').forEach(opt => {
                opt.classList.toggle('selected', opt.dataset.color === projeto.cor);
            });
        }

        // =================================================================
        // SELEÇÃO DE COR
        // =================================================================
        
        function selecionarCor(element) {
            document.querySelectorAll('.color-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            element.classList.add('selected');
            document.getElementById('projeto-cor').value = element.dataset.color;
        }

        // =================================================================
        // SALVAR PROJETO
        // =================================================================
        
        async function salvarProjeto(event) {
            event.preventDefault();
            
            const id = document.getElementById('projeto-id').value;
            const nome = document.getElementById('projeto-nome').value.trim();
            const descricao = document.getElementById('projeto-descricao').value.trim();
            const status = document.getElementById('projeto-status').value;
            const cor = document.getElementById('projeto-cor').value;
            const dataInicio = document.getElementById('projeto-data-inicio').value;
            const dataFim = document.getElementById('projeto-data-fim').value;

            // Validações
            if (!nome || nome.length < 3) {
                Utils.showToast('Nome deve ter pelo menos 3 caracteres', 'error');
                return;
            }

            if (dataInicio && dataFim && new Date(dataFim) < new Date(dataInicio)) {
                Utils.showToast('Data de fim não pode ser anterior à data de início', 'error');
                return;
            }

            const btnSubmit = event.target.querySelector('button[type="submit"]');
            const textoBotao = btnSubmit.innerHTML;
            btnSubmit.disabled = true;
            btnSubmit.innerHTML = '<span class="btn-icon">⏳</span><span class="btn-text">Salvando...</span>';

            try {
                const url = id ? `/api/projetos/${id}` : '/api/projetos';
                const method = id ? 'PUT' : 'POST';

                const response = await fetch(url, {
                    method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        nome,
                        descricao,
                        status,
                        cor,
                        dataInicio: dataInicio || null,
                        dataFim: dataFim || null
                    })
                });

                const data = await response.json();

                if (data.success) {
                    Utils.showToast(
                        id ? '✅ Projeto atualizado com sucesso!' : '✅ Projeto criado com sucesso!',
                        'success'
                    );
                    fecharModal();
                    await carregarProjetos();
                } else {
                    Utils.showToast(`❌ ${data.message}`, 'error');
                }
            } catch (error) {
                console.error('❌ Erro ao salvar projeto:', error);
                Utils.showToast('Erro ao salvar projeto', 'error');
            } finally {
                btnSubmit.disabled = false;
                btnSubmit.innerHTML = textoBotao;
            }
        }

        // =================================================================
        // EXCLUSÃO DE PROJETOS
        // =================================================================
        
        async function excluirProjeto(id, nome) {
            const confirmacao = confirm(
                `🗑️ Tem certeza que deseja excluir o projeto "${nome}"?\n\nAs tarefas associadas serão desvinculadas, mas não excluídas.`
            );

            if (!confirmacao) return;

            try {
                const response = await fetch(`/api/projetos/${id}`, {
                    method: 'DELETE'
                });

                const data = await response.json();

                if (data.success) {
                    Utils.showToast('✅ Projeto excluído com sucesso!', 'success');
                    await carregarProjetos();
                } else {
                    Utils.showToast(`❌ ${data.message}`, 'error');
                }
            } catch (error) {
                console.error('❌ Erro ao excluir projeto:', error);
                Utils.showToast('Erro ao excluir projeto', 'error');
            }
        }

        // =================================================================
        // VISUALIZAÇÃO DE DETALHES
        // =================================================================
        
        async function verDetalhes(id) {
            try {
                const response = await fetch(`/api/projetos/${id}`);

                if (!response.ok) throw new Error(`HTTP ${response.status}`);

                const data = await response.json();

                if (data.success) {
                    const projeto = data.data;
                    const stats = projeto.estatisticas || {};
                    const diasRestantes = Utils.calcularDiasRestantes(projeto.dataFim);

                    document.getElementById('detalhes-nome').textContent = `🎯 ${projeto.nome}`;

                    document.getElementById('detalhes-content').innerHTML = `
                        <div class="detalhes-container">
                            <!-- Informações do Projeto -->
                            <section class="detalhes-section">
                                <h3 class="section-title">📋 Informações do Projeto</h3>
                                <div class="info-grid">
                                    <div class="info-item">
                                        <span class="info-label">Status:</span>
                                        <span class="info-value">${Utils.formatarStatus(projeto.status)}</span>
                                    </div>
                                    <div class="info-item">
                                        <span class="info-label">Descrição:</span>
                                        <span class="info-value">${projeto.descricao || 'Sem descrição'}</span>
                                    </div>
                                    <div class="info-item">
                                        <span class="info-label">Criado em:</span>
                                        <span class="info-value">${Utils.formatarData(projeto.dataCriacao)}</span>
                                    </div>
                                    ${projeto.dataInicio ? `
                                        <div class="info-item">
                                            <span class="info-label">Início:</span>
                                            <span class="info-value">${Utils.formatarData(projeto.dataInicio)}</span>
                                        </div>
                                    ` : ''}
                                    ${projeto.dataFim ? `
                                        <div class="info-item ${diasRestantes < 0 ? 'text-danger' : ''}">
                                            <span class="info-label">Vencimento:</span>
                                            <span class="info-value">
                                                ${Utils.formatarData(projeto.dataFim)}
                                                ${diasRestantes !== null ? `<br>(${Math.abs(diasRestantes)} dia(s))` : ''}
                                            </span>
                                        </div>
                                    ` : ''}
                                </div>
                            </section>

                            <!-- Estatísticas -->
                            <section class="detalhes-section">
                                <h3 class="section-title">📊 Estatísticas</h3>
                                <div class="stats-detalhes-grid">
                                    <div class="stat-detail-card">
                                        <div class="stat-icon">📋</div>
                                        <div class="stat-info">
                                            <span class="stat-number">${stats.totalTarefas || 0}</span>
                                            <span class="stat-text">Total de Tarefas</span>
                                        </div>
                                    </div>
                                    <div class="stat-detail-card">
                                        <div class="stat-icon">✅</div>
                                        <div class="stat-info">
                                            <span class="stat-number">${stats.tarefasConcluidas || 0}</span>
                                            <span class="stat-text">Concluídas</span>
                                        </div>
                                    </div>
                                    <div class="stat-detail-card">
                                        <div class="stat-icon">⏳</div>
                                        <div class="stat-info">
                                            <span class="stat-number">${stats.tarefasPendentes || 0}</span>
                                            <span class="stat-text">Pendentes</span>
                                        </div>
                                    </div>
                                    <div class="stat-detail-card">
                                        <div class="stat-icon">📈</div>
                                        <div class="stat-info">
                                            <span class="stat-number">${stats.progresso || 0}%</span>
                                            <span class="stat-text">Progresso</span>
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- Progress Bar Detalhada -->
                                <div class="progress-detalhes">
                                    <div class="progress-header">
                                        <span class="progress-title">Progresso do Projeto</span>
                                        <span class="progress-percentage">${stats.progresso || 0}%</span>
                                    </div>
                                    <div class="progress-bar-large">
                                        <div class="progress-fill-large" style="width: ${stats.progresso || 0}%; background: ${projeto.cor};"></div>
                                    </div>
                                </div>
                            </section>

                            <!-- Formulário de Nova Tarefa -->
                            <section class="detalhes-section form-section">
                                <h3 class="section-title">➕ Adicionar Nova Tarefa</h3>
                                <form onsubmit="adicionarTarefaAoProjeto(event, '${projeto.id}')" class="form-tarefa-inline">
                                    <div class="form-row">
                                        <div class="form-group">
                                            <input type="text" id="tarefa-titulo" class="form-control form-control-sm" 
                                                   placeholder="Título da tarefa" maxlength="100" required>
                                        </div>
                                    </div>
                                    <div class="form-row grid-3">
                                        <div class="form-group">
                                            <input type="text" id="tarefa-descricao" class="form-control form-control-sm" 
                                                   placeholder="Descrição (opcional)" maxlength="500">
                                        </div>
                                        <div class="form-group">
                                            <select id="tarefa-prioridade" class="form-control form-control-sm">
                                                <option value="baixa">🟢 Baixa</option>
                                                <option value="media" selected>🟡 Média</option>
                                                <option value="alta">🔴 Alta</option>
                                            </select>
                                        </div>
                                        <div class="form-group">
                                            <button type="submit" class="btn-primary btn-sm">
                                                ➕ Adicionar
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            </section>

                            <!-- Lista de Tarefas -->
                            <section class="detalhes-section">
                                <h3 class="section-title">
                                    📋 Tarefas do Projeto
                                    <span class="badge">${projeto.tarefas.length}</span>
                                </h3>
                                <div class="tarefas-detalhes">
                                    ${projeto.tarefas.length > 0 ? `
                                        ${projeto.tarefas.map(t => `
                                            <div class="tarefa-detalhes-item" id="tarefa-${t.id}" data-prioridade="${t.prioridade}">
                                                <div class="tarefa-checkbox-wrapper">
                                                    <input type="checkbox" class="tarefa-checkbox" 
                                                           ${t.concluida ? 'checked' : ''} 
                                                           onchange="alternarTarefaProjeto('${t.id}', this.checked, '${projeto.id}')"
                                                           aria-label="Marcar tarefa como concluída">
                                                </div>
                                                <div class="tarefa-info">
                                                    <h4 class="tarefa-titulo ${t.concluida ? 'concluida' : ''}">
                                                        ${t.titulo}
                                                    </h4>
                                                    ${t.descricao ? `<p class="tarefa-desc">${t.descricao}</p>` : ''}
                                                    <div class="tarefa-meta">
                                                        <span class="prioridade-badge prioridade-${t.prioridade}">
                                                            ${t.prioridade.toUpperCase()}
                                                        </span>
                                                        <span class="tarefa-data">
                                                            📅 ${Utils.formatarData(t.dataCriacao)}
                                                        </span>
                                                    </div>
                                                </div>
                                                <button class="btn-delete" 
                                                        onclick="removerTarefaDoProjeto('${t.id}', '${projeto.id}')"
                                                        aria-label="Excluir tarefa"
                                                        title="Excluir tarefa">
                                                    🗑️
                                                </button>
                                            </div>
                                        `).join('')}
                                    ` : `
                                        <div class="empty-tarefas">
                                            <p>📝 Nenhuma tarefa neste projeto</p>
                                            <span class="hint">Adicione tarefas usando o formulário acima</span>
                                        </div>
                                    `}
                                </div>
                            </section>

                            <!-- Ações Finais -->
                            <section class="detalhes-actions">
                                <button class="btn-primary" onclick="editarProjeto('${projeto.id}'); fecharModalDetalhes();">
                                    <span class="btn-icon">✏️</span>
                                    <span class="btn-text">Editar Projeto</span>
                                </button>
                                <button class="btn-secondary" onclick="fecharModalDetalhes()">
                                    <span class="btn-icon">❌</span>
                                    <span class="btn-text">Fechar</span>
                                </button>
                            </section>
                        </div>
                    `;

                    document.getElementById('modal-detalhes').classList.add('active');
                } else {
                    Utils.showToast('Projeto não encontrado', 'error');
                }
            } catch (error) {
                console.error('❌ Erro ao carregar detalhes:', error);
                Utils.showToast('Erro ao carregar detalhes do projeto', 'error');
            }
        }

        // =================================================================
        // GERENCIAMENTO DE TAREFAS
        // =================================================================
        
        async function adicionarTarefaAoProjeto(event, projetoId) {
            event.preventDefault();

            const titulo = document.getElementById('tarefa-titulo').value.trim();
            const descricao = document.getElementById('tarefa-descricao').value.trim();
            const prioridade = document.getElementById('tarefa-prioridade').value;

            if (!titulo || titulo.length < 3) {
                Utils.showToast('Título deve ter pelo menos 3 caracteres', 'error');
                return;
            }

            const btnSubmit = event.target.querySelector('button[type="submit"]');
            btnSubmit.disabled = true;
            const textoBotao = btnSubmit.innerHTML;
            btnSubmit.innerHTML = '<span class="btn-icon">⏳</span>';

            try {
                const response = await fetch(`/api/projetos/${projetoId}/tarefas`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ titulo, descricao, prioridade })
                });

                const data = await response.json();

                if (data.success) {
                    Utils.showToast('✅ Tarefa adicionada com sucesso!', 'success');
                    event.target.reset();
                    await verDetalhes(projetoId);
                    await carregarProjetos();
                } else {
                    Utils.showToast(`❌ ${data.message}`, 'error');
                }
            } catch (error) {
                console.error('❌ Erro ao adicionar tarefa:', error);
                Utils.showToast('Erro ao adicionar tarefa', 'error');
            } finally {
                btnSubmit.disabled = false;
                btnSubmit.innerHTML = textoBotao;
            }
        }

        async function alternarTarefaProjeto(tarefaId, concluida, projetoId) {
            try {
                const response = await fetch(`/api/tarefas/${tarefaId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ concluida })
                });

                if (response.ok) {
                    await verDetalhes(projetoId);
                    await carregarProjetos();
                    Utils.showToast(concluida ? '✅ Tarefa concluída!' : '⏳ Tarefa marcada como pendente', 'success');
                }
            } catch (error) {
                console.error('❌ Erro ao atualizar tarefa:', error);
                Utils.showToast('Erro ao atualizar tarefa', 'error');
            }
        }

        async function removerTarefaDoProjeto(tarefaId, projetoId) {
            if (!confirm('🗑️ Tem certeza que deseja excluir esta tarefa?\n\nEsta ação é irreversível.')) {
                return;
            }

            try {
                const response = await fetch(`/api/tarefas/${tarefaId}`, {
                    method: 'DELETE'
                });

                const data = await response.json();

                if (data.success) {
                    Utils.showToast('✅ Tarefa excluída com sucesso!', 'success');
                    await verDetalhes(projetoId);
                    await carregarProjetos();
                } else {
                    Utils.showToast(`❌ ${data.message}`, 'error');
                }
            } catch (error) {
                console.error('❌ Erro ao excluir tarefa:', error);
                Utils.showToast('Erro ao excluir tarefa', 'error');
            }
        }

        // =================================================================
        // CONFIGURAÇÃO DE FORMULÁRIOS
        // =================================================================
        
        function configurarFormularios() {
            const formProjeto = document.getElementById('form-projeto');
            if (formProjeto) {
                formProjeto.addEventListener('submit', salvarProjeto);
            }
        }

        // =================================================================
        // ATALHOS DE TECLADO
        // =================================================================
        
        function configurarAtalhosTeclado() {
            document.addEventListener('keydown', (e) => {
                // Esc para fechar modal
                if (e.key === 'Escape') {
                    fecharModal();
                    fecharModalDetalhes();
                }
                // Ctrl+N para novo projeto
                if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                    e.preventDefault();
                    abrirModalNovoProjeto();
                }
                // Ctrl+R para recarregar
                if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
                    e.preventDefault();
                    carregarProjetos();
                }
            });
        }

        // =================================================================
        // GERENCIAMENTO DE MODAIS
        // =================================================================
        
        // Fecha modal ao clicar fora
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-backdrop')) {
                fecharModal();
                fecharModalDetalhes();
            }
        });

        // =================================================================
        // UTILITÁRIOS EXTRAS
        // =================================================================
        
        // Recarregar projetos a cada 30 segundos (opcional)
        // setInterval(carregarProjetos, 30000);

        // Sincronizar ao voltar para a aba
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                carregarProjetos();
            }
        });