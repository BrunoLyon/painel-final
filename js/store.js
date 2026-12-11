// js/store.js

/**
 * Estado Global Simples para Cache de Dados
 */
const store = {
    unidades: null,
    equipamentos: null, // Ultimas leituras processadas
    usuarioLogado: null,

    // Listeners para quando o estado mudar (opcional para reatividade futura)
    listeners: [],

    subscribe(callback) {
        this.listeners.push(callback);
    },

    notify() {
        this.listeners.forEach(cb => cb(this));
    },

    setUnidades(data) {
        this.unidades = data;
        this.notify();
    },

    setEquipamentos(data) {
        this.equipamentos = data;
        this.notify();
    }
};

export default store;