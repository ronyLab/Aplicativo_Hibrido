class GerenciadorTarefas {
    constructor() {
        this.tarefas = [];
        this.init();
    }
    
    async init() {
        await this.carregarTarefas();
        this.configurarEventos();
    }
    
    async carregarTarefas() {
        try {
            const response = await fetch('/api/tarefas');
            const data = await response.json();
            
            if (data.success) {
                this.tarefas = data.data;
                this.renderizarTarefas();
                this.atualizarEstatisticas();
            }
        } catch (error) {
            console.error('Erro ao carregar tarefas:', error);
        }
    }
    
    renderizarTarefas() {
        const container = document.getElementById('lista-tarefas');
        if (!container) return;
        
        container.innerHTML = this.tarefas.map(tarefa => `
            <div class="task-card prioridade-${tarefa.prioridade} ${tarefa.concluida ? 'task-completed' : ''}">
                <div class="task-header">
                    <input type="checkbox" 
                           ${tarefa.concluida ? 'checked' : ''} 
                           onchange="gerenciador.alternarStatus(${tarefa.id}, this.checked)">
                    <h3>${tarefa.titulo}</h3>
                    <button class="btn-delete" onclick="gerenciador.excluirTarefa(${tarefa.id})">🗑️</button>
                </div>
                <p>${tarefa.descricao}</p>
                <div class="task-meta">
                    <span class="prioridade">📍 ${tarefa.prioridade}</span>
                    <span class="data">📅 ${tarefa.dataCriacao}</span>
                </div>
            </div>
        `).join('');
    }
    
    async adicionarTarefa(titulo, descricao, prioridade) {
        try {
            const response = await fetch('/api/tarefas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ titulo, descricao, prioridade })
            });
            
            if (response.ok) {
                await this.carregarTarefas();
                this.limparFormulario();
            }
        } catch (error) {
            console.error('Erro ao adicionar tarefa:', error);
        }
    }
    
    // Mais métodos...
}

// Inicializar quando DOM carregar
document.addEventListener('DOMContentLoaded', () => {
    window.gerenciador = new GerenciadorTarefas();
});
