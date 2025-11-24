import React, { useState, useEffect } from 'react';
import { User, Store, Ticket, Search, LogOut, PlusCircle, CheckCircle, List, Wallet, Tag, XCircle, AlertCircle } from 'lucide-react';

// --- UTILITÁRIOS E CONFIGURAÇÕES ---

// Simula validação básica
const isValidEmail = (email) => /\S+@\S+\.\S+/.test(email);
const generateHash = (length) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Formatação de data
const formatDate = (dateString) => {
  if (!dateString) return '-';
  const options = { day: '2-digit', month: '2-digit', year: 'numeric' };
  return new Date(dateString).toLocaleDateString('pt-BR', options);
};

// Categorias iniciais (Mock para popular o select)
const CATEGORIAS = [
  { id: 1, nome: 'Alimentação' },
  { id: 2, nome: 'Saúde/Farmácia' },
  { id: 3, nome: 'Vestuário' },
  { id: 4, nome: 'Serviços' },
  { id: 5, nome: 'Lazer' }
];

// --- COMPONENTE PRINCIPAL ---

export default function App() {
  // --- ESTADOS DO SISTEMA (Banco de Dados Local) ---
  const [view, setView] = useState('login'); // login, merchant-dash, associate-dash
  const [currentUser, setCurrentUser] = useState(null);
  const [notification, setNotification] = useState(null);

  // Dados persistentes
  const [associates, setAssociates] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [coupons, setCoupons] = useState([]); // Tabela CUPOM
  const [reservations, setReservations] = useState([]); // Tabela CUPOM_ASSOCIADO

  // Carregar dados ao iniciar
  useEffect(() => {
    const loadData = () => {
      const storedAssociates = JSON.parse(localStorage.getItem('sys_associates')) || [];
      const storedMerchants = JSON.parse(localStorage.getItem('sys_merchants')) || [];
      const storedCoupons = JSON.parse(localStorage.getItem('sys_coupons')) || [];
      const storedReservations = JSON.parse(localStorage.getItem('sys_reservations')) || [];

      setAssociates(storedAssociates);
      setMerchants(storedMerchants);
      setCoupons(storedCoupons);
      setReservations(storedReservations);
    };
    loadData();
  }, []);

  // Salvar dados quando alterados
  useEffect(() => localStorage.setItem('sys_associates', JSON.stringify(associates)), [associates]);
  useEffect(() => localStorage.setItem('sys_merchants', JSON.stringify(merchants)), [merchants]);
  useEffect(() => localStorage.setItem('sys_coupons', JSON.stringify(coupons)), [coupons]);
  useEffect(() => localStorage.setItem('sys_reservations', JSON.stringify(reservations)), [reservations]);

  // Função de Notificação
  const notify = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // --- LÓGICA DE NEGÓCIO ---

  // RF001 & RF002: Login e Cadastro
  const handleLogin = (type, identifier, password) => {
    if (type === 'associate') {
      const user = associates.find(u => u.cpf === identifier && u.password === password);
      if (user) {
        setCurrentUser({ ...user, type: 'associate' });
        setView('associate-dash');
        return;
      }
    } else {
      const user = merchants.find(u => u.cnpj === identifier && u.password === password);
      if (user) {
        setCurrentUser({ ...user, type: 'merchant' });
        setView('merchant-dash');
        return;
      }
    }
    notify('Credenciais inválidas!', 'error');
  };

  const handleRegister = (type, data) => {
    if (type === 'associate') {
      if (associates.some(u => u.cpf === data.cpf)) return notify('CPF já cadastrado', 'error');
      setAssociates([...associates, data]);
    } else {
      if (merchants.some(u => u.cnpj === data.cnpj)) return notify('CNPJ já cadastrado', 'error');
      setMerchants([...merchants, data]);
    }
    notify('Cadastro realizado com sucesso! Faça login.');
    setView('login');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setView('login');
  };

  // --- RENDERIZAÇÃO ---

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      {/* Notificação Toast */}
      {notification && (
        <div className={`fixed top-4 right-4 p-4 rounded shadow-lg z-50 text-white ${notification.type === 'error' ? 'bg-red-500' : 'bg-green-600'}`}>
          {notification.msg}
        </div>
      )}

      {/* Roteamento Simples */}
      {view === 'login' && (
        <AuthScreen onLogin={handleLogin} onRegister={handleRegister} />
      )}
      
      {view === 'merchant-dash' && currentUser && (
        <MerchantDashboard 
          user={currentUser} 
          onLogout={handleLogout}
          coupons={coupons}
          setCoupons={setCoupons}
          reservations={reservations}
          setReservations={setReservations}
          notify={notify}
        />
      )}

      {view === 'associate-dash' && currentUser && (
        <AssociateDashboard
          user={currentUser}
          onLogout={handleLogout}
          coupons={coupons}
          merchants={merchants}
          reservations={reservations}
          setReservations={setReservations}
          notify={notify}
        />
      )}
    </div>
  );
}

// --- TELA DE LOGIN / CADASTRO (RF001, RF002) ---
function AuthScreen({ onLogin, onRegister }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [userType, setUserType] = useState('associate'); // 'associate' or 'merchant'
  
  // Form States
  const [formData, setFormData] = useState({
    name: '', identifier: '', email: '', password: '', confirmPass: '', 
    category: '1', address: '', phone: ''
  });

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isRegistering) {
      if (formData.password !== formData.confirmPass) return alert("Senhas não coincidem");
      const payload = userType === 'associate' 
        ? { nome: formData.name, cpf: formData.identifier, email: formData.email, password: formData.password }
        : { razao_social: formData.name, cnpj: formData.identifier, email: formData.email, password: formData.password, id_categoria: formData.category };
      onRegister(userType, payload);
    } else {
      onLogin(userType, formData.identifier, formData.password);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-600 to-indigo-800 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-6 bg-slate-50 border-b flex justify-between items-center">
          <h1 className="text-xl font-bold text-blue-800 flex items-center gap-2">
            <Tag className="w-6 h-6" /> CupomFácil
          </h1>
          <div className="text-xs font-mono text-slate-400">v1.0 MVP</div>
        </div>

        <div className="p-6">
          <div className="flex gap-2 mb-6 bg-slate-100 p-1 rounded-lg">
            <button 
              onClick={() => setUserType('associate')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${userType === 'associate' ? 'bg-white shadow text-blue-600' : 'text-slate-500 hover:bg-slate-200'}`}
            >
              Sou Associado
            </button>
            <button 
              onClick={() => setUserType('merchant')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${userType === 'merchant' ? 'bg-white shadow text-indigo-600' : 'text-slate-500 hover:bg-slate-200'}`}
            >
              Sou Comerciante
            </button>
          </div>

          <h2 className="text-2xl font-bold mb-4 text-center">
            {isRegistering ? 'Criar Nova Conta' : 'Acesse sua Conta'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegistering && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    {userType === 'associate' ? 'Nome Completo' : 'Razão Social'}
                  </label>
                  <input required name="name" onChange={handleChange} className="w-full mt-1 p-2 border rounded focus:ring-2 ring-blue-500 outline-none" placeholder={userType === 'associate' ? "Seu nome" : "Nome da Empresa"} />
                </div>
                {userType === 'merchant' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Categoria</label>
                    <select name="category" onChange={handleChange} className="w-full mt-1 p-2 border rounded">
                      {CATEGORIAS.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700">E-mail</label>
                  <input required type="email" name="email" onChange={handleChange} className="w-full mt-1 p-2 border rounded focus:ring-2 ring-blue-500 outline-none" placeholder="usuario@email.com" />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700">
                {userType === 'associate' ? 'CPF' : 'CNPJ'}
              </label>
              <input required name="identifier" onChange={handleChange} className="w-full mt-1 p-2 border rounded focus:ring-2 ring-blue-500 outline-none" placeholder="Apenas números" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Senha</label>
              <input required type="password" name="password" onChange={handleChange} className="w-full mt-1 p-2 border rounded focus:ring-2 ring-blue-500 outline-none" />
            </div>

            {isRegistering && (
              <div>
                <label className="block text-sm font-medium text-slate-700">Confirmar Senha</label>
                <input required type="password" name="confirmPass" onChange={handleChange} className="w-full mt-1 p-2 border rounded focus:ring-2 ring-blue-500 outline-none" />
              </div>
            )}

            <button type="submit" className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded shadow transition-transform active:scale-95">
              {isRegistering ? 'Cadastrar' : 'Entrar'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm">
            <button onClick={() => setIsRegistering(!isRegistering)} className="text-blue-600 hover:underline">
              {isRegistering ? 'Já tenho conta? Fazer Login' : 'Não tem conta? Cadastre-se'}
            </button>
            {!isRegistering && (
              <div className="mt-2 text-slate-400 text-xs cursor-pointer hover:text-slate-600">Esqueci minha senha</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// --- DASHBOARD COMERCIANTE (RF003, RF004, RF005) ---
function MerchantDashboard({ user, onLogout, coupons, setCoupons, reservations, setReservations, notify }) {
  const [tab, setTab] = useState('new'); // new, manage, validate

  // RF003: Cadastro de Cupons
  const handleCreateCoupon = (e) => {
    e.preventDefault();
    const form = e.target;
    const title = form.title.value;
    const desc = parseFloat(form.discount.value);
    const qty = parseInt(form.qty.value);
    const start = form.start.value;
    const end = form.end.value;

    if (new Date(end) < new Date(start)) return notify('Data fim deve ser maior que início', 'error');

    const newCoupons = [];
    // Geração em lote conforme a quantidade
    for (let i = 0; i < qty; i++) {
      newCoupons.push({
        num_cupom: generateHash(12), // Hash único de 12 posições
        tit_cupom: title,
        cnpj_comercio: user.cnpj,
        dta_emissao_cupom: new Date().toISOString(),
        dta_inicio_cupom: start,
        dta_termino_cupom: end,
        per_desc_cupom: desc,
        status: 'active' // active, reserved (via CUPOM_ASSOCIADO), used
      });
    }

    setCoupons([...coupons, ...newCoupons]);
    notify(`${qty} cupons gerados com sucesso!`);
    form.reset();
    setTab('manage');
  };

  // RF004: Registrar Uso
  const handleValidateCoupon = (code) => {
    // 1. Achar o cupom
    const coupon = coupons.find(c => c.num_cupom === code && c.cnpj_comercio === user.cnpj);
    
    if (!coupon) return notify('Cupom não encontrado ou não pertence a este comércio', 'error');
    if (new Date(coupon.dta_termino_cupom) < new Date()) return notify('Cupom vencido!', 'error');

    // 2. Verificar se está reservado
    const reservation = reservations.find(r => r.num_cupom === code);
    
    if (!reservation) return notify('Este cupom não foi reservado por nenhum associado.', 'error');
    if (reservation.dta_uso_cupom_associado) return notify('Cupom já utilizado anteriormente.', 'error');

    // 3. Confirmar uso (Atualiza tabela CUPOM_ASSOCIADO)
    const updatedReservations = reservations.map(r => 
      r.num_cupom === code 
        ? { ...r, dta_uso_cupom_associado: new Date().toISOString() } 
        : r
    );
    setReservations(updatedReservations);
    
    // Opcional: Atualizar status no cupom principal se necessário, mas a lógica de 'usado' fica na tabela associativa
    notify('Uso do cupom registrado com sucesso!');
  };

  // RF005: Consultar Cupons (Filtros e Visualização)
  const myCoupons = coupons.filter(c => c.cnpj_comercio === user.cnpj);
  
  // Função auxiliar para saber status real (cruzando com reservas)
  const getCouponStatus = (coupon) => {
    const res = reservations.find(r => r.num_cupom === coupon.num_cupom);
    if (!res) {
        if (new Date(coupon.dta_termino_cupom) < new Date()) return 'Vencido';
        return 'Disponível';
    }
    if (res.dta_uso_cupom_associado) return 'Utilizado';
    return 'Reservado';
  };

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="bg-indigo-700 text-white p-4 shadow-md flex justify-between items-center">
        <div>
          <h1 className="font-bold text-lg">{user.razao_social}</h1>
          <p className="text-indigo-200 text-xs">Painel do Comerciante</p>
        </div>
        <button onClick={onLogout} className="flex items-center gap-2 hover:bg-indigo-600 px-3 py-1 rounded">
          <LogOut size={16} /> Sair
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r hidden md:block">
          <nav className="p-4 space-y-2">
            <button onClick={() => setTab('new')} className={`w-full text-left p-3 rounded flex items-center gap-3 ${tab === 'new' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'hover:bg-slate-50'}`}>
              <PlusCircle size={20} /> Novo Cupom
            </button>
            <button onClick={() => setTab('manage')} className={`w-full text-left p-3 rounded flex items-center gap-3 ${tab === 'manage' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'hover:bg-slate-50'}`}>
              <List size={20} /> Meus Cupons
            </button>
            <button onClick={() => setTab('validate')} className={`w-full text-left p-3 rounded flex items-center gap-3 ${tab === 'validate' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'hover:bg-slate-50'}`}>
              <CheckCircle size={20} /> Validar Uso
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-6 bg-slate-50">
          
          {tab === 'new' && (
            <div className="max-w-2xl mx-auto bg-white p-8 rounded shadow">
              <h2 className="text-2xl font-bold mb-6 text-slate-700">Cadastrar Promoção (RF003)</h2>
              <form onSubmit={handleCreateCoupon} className="space-y-4">
                <div>
                  <label className="label">Título da Promoção</label>
                  <input name="title" required className="input-field" placeholder="Ex: 10% Off no Almoço" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">% Desconto</label>
                    <input name="discount" type="number" step="0.1" required className="input-field" placeholder="10" />
                  </div>
                  <div>
                    <label className="label">Qtd. Cupons</label>
                    <input name="qty" type="number" min="1" max="1000" required className="input-field" placeholder="50" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Início Validade</label>
                    <input name="start" type="date" required className="input-field" />
                  </div>
                  <div>
                    <label className="label">Fim Validade</label>
                    <input name="end" type="date" required className="input-field" />
                  </div>
                </div>
                <button type="submit" className="btn-primary w-full mt-4">
                  Gerar Cupons
                </button>
              </form>
            </div>
          )}

          {tab === 'manage' && (
            <div>
              <h2 className="text-2xl font-bold mb-4 text-slate-700">Gerenciar Cupons (RF005)</h2>
              <div className="bg-white rounded shadow overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-100 border-b">
                    <tr>
                      <th className="p-4">Promoção</th>
                      <th className="p-4">Código (Hash)</th>
                      <th className="p-4">Validade</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myCoupons.length === 0 ? (
                      <tr><td colSpan="4" className="p-4 text-center text-slate-500">Nenhum cupom gerado.</td></tr>
                    ) : (
                      myCoupons
                      .sort((a,b) => new Date(b.dta_inicio_cupom) - new Date(a.dta_inicio_cupom))
                      .map((c, idx) => {
                        const status = getCouponStatus(c);
                        const statusColor = status === 'Utilizado' ? 'text-green-600' : status === 'Reservado' ? 'text-orange-500' : status === 'Vencido' ? 'text-red-500' : 'text-blue-500';
                        return (
                          <tr key={idx} className="border-b hover:bg-slate-50">
                            <td className="p-4 font-medium">{c.tit_cupom} <span className="text-xs text-gray-400 block">{c.per_desc_cupom}% OFF</span></td>
                            <td className="p-4 font-mono bg-slate-50 w-32">{c.num_cupom}</td>
                            <td className="p-4">{formatDate(c.dta_inicio_cupom)} até {formatDate(c.dta_termino_cupom)}</td>
                            <td className={`p-4 font-bold ${statusColor}`}>{status}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'validate' && (
            <div className="max-w-md mx-auto mt-10 text-center">
              <div className="bg-white p-8 rounded shadow-lg">
                <div className="mx-auto bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle className="text-green-600 w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold mb-2">Validar Cupom do Cliente</h2>
                <p className="text-slate-500 mb-6 text-sm">Insira o código apresentado pelo associado para registrar o uso.</p>
                <form onSubmit={(e) => { e.preventDefault(); handleValidateCoupon(e.target.code.value); e.target.reset(); }}>
                  <input name="code" className="text-center text-2xl font-mono uppercase tracking-widest w-full border-2 border-dashed border-slate-300 p-3 rounded mb-4 focus:border-indigo-500 outline-none" placeholder="CÓDIGO123" />
                  <button className="w-full btn-primary">Confirmar Uso (RF004)</button>
                </form>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

// --- DASHBOARD ASSOCIADO (RF006, RF007) ---
function AssociateDashboard({ user, onLogout, coupons, merchants, reservations, setReservations, notify }) {
  const [tab, setTab] = useState('market'); // market, wallet

  // RF006: Reservar Cupom
  const handleReserve = (coupon) => {
    // Verificar se já tem reserva para este cupom
    if (reservations.some(r => r.num_cupom === coupon.num_cupom)) {
      return notify('Este cupom já foi reservado por alguém.', 'error');
    }

    // Criar reserva (CUPOM_ASSOCIADO)
    const newReservation = {
      id_cupom_associado: Date.now(), // ID simples
      num_cupom: coupon.num_cupom,
      cpf_associado: user.cpf,
      dta_cupom_associado: new Date().toISOString(), // data da reserva
      dta_uso_cupom_associado: null // null até ser usado
    };

    setReservations([...reservations, newReservation]);
    notify('Cupom reservado com sucesso! Veja em "Meus Cupons".');
  };

  // Filtrar cupons disponíveis no mercado (Não vencidos e não reservados)
  const availableCoupons = coupons.filter(c => {
    const isExpired = new Date(c.dta_termino_cupom) < new Date();
    const isReserved = reservations.some(r => r.num_cupom === c.num_cupom);
    return !isExpired && !isReserved;
  });

  // Meus cupons (Reservados por mim)
  const myReservations = reservations.filter(r => r.cpf_associado === user.cpf);

  return (
    <div className="flex flex-col h-screen">
      <header className="bg-blue-600 text-white p-4 shadow-md flex justify-between items-center">
        <div>
          <h1 className="font-bold text-lg">Olá, {user.nome}</h1>
          <p className="text-blue-200 text-xs">Associado</p>
        </div>
        <button onClick={onLogout} className="flex items-center gap-2 hover:bg-blue-500 px-3 py-1 rounded">
          <LogOut size={16} /> Sair
        </button>
      </header>

      <div className="flex justify-center bg-white border-b shadow-sm">
        <button onClick={() => setTab('market')} className={`px-6 py-3 flex items-center gap-2 border-b-2 ${tab === 'market' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>
          <Search size={18} /> Disponíveis
        </button>
        <button onClick={() => setTab('wallet')} className={`px-6 py-3 flex items-center gap-2 border-b-2 ${tab === 'wallet' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>
          <Wallet size={18} /> Minha Carteira
        </button>
      </div>

      <main className="flex-1 overflow-auto p-4 bg-slate-50">
        <div className="max-w-4xl mx-auto">
          
          {tab === 'market' && (
            <>
            <h2 className="text-xl font-bold mb-4 text-slate-700">Cupons Disponíveis (RF006)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {availableCoupons.length === 0 ? (
                <p className="text-slate-500">Nenhum cupom disponível no momento.</p>
              ) : availableCoupons.map(c => {
                const merchant = merchants.find(m => m.cnpj === c.cnpj_comercio);
                const category = CATEGORIAS.find(cat => cat.id == merchant?.id_categoria)?.nome || 'Geral';
                
                return (
                  <div key={c.num_cupom} className="bg-white p-4 rounded-lg shadow border hover:shadow-md transition-shadow flex justify-between">
                    <div>
                      <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded uppercase">{category}</span>
                      <h3 className="font-bold text-lg mt-2">{merchant?.razao_social}</h3>
                      <p className="text-slate-600">{c.tit_cupom}</p>
                      <p className="text-2xl font-bold text-green-600 mt-1">{c.per_desc_cupom}% OFF</p>
                      <p className="text-xs text-slate-400 mt-2">Válido até {formatDate(c.dta_termino_cupom)}</p>
                    </div>
                    <div className="flex flex-col justify-end">
                      <button onClick={() => handleReserve(c)} className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 shadow">
                        Reservar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            </>
          )}

          {tab === 'wallet' && (
             <>
             <h2 className="text-xl font-bold mb-4 text-slate-700">Meus Cupons Reservados (RF007)</h2>
             <div className="space-y-4">
               {myReservations.length === 0 ? <p className="text-slate-500">Você ainda não reservou cupons.</p> : 
               myReservations
               .sort((a,b) => new Date(b.dta_cupom_associado) - new Date(a.dta_cupom_associado))
               .map(r => {
                 const coupon = coupons.find(c => c.num_cupom === r.num_cupom);
                 if (!coupon) return null; // Defesa
                 const merchant = merchants.find(m => m.cnpj === coupon.cnpj_comercio);
                 const isUsed = !!r.dta_uso_cupom_associado;
                 const isExpired = !isUsed && new Date(coupon.dta_termino_cupom) < new Date();

                 return (
                   <div key={r.id_cupom_associado} className={`bg-white p-4 rounded border-l-4 shadow-sm ${isUsed ? 'border-green-500 opacity-75' : isExpired ? 'border-red-500 opacity-75' : 'border-blue-500'}`}>
                     <div className="flex justify-between items-start">
                       <div>
                         <h3 className="font-bold text-lg">{merchant?.razao_social}</h3>
                         <p className="text-slate-800 font-medium">{coupon.tit_cupom}</p>
                         <div className="flex gap-2 mt-2">
                           <span className={`text-xs px-2 py-1 rounded font-bold ${isUsed ? 'bg-green-100 text-green-800' : isExpired ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
                             {isUsed ? 'UTILIZADO' : isExpired ? 'EXPIRADO' : 'ATIVO'}
                           </span>
                           <span className="text-xs text-slate-500 px-2 py-1">Reserva: {formatDate(r.dta_cupom_associado)}</span>
                         </div>
                       </div>
                       {!isUsed && !isExpired && (
                         <div className="text-center bg-slate-100 p-2 rounded border border-dashed border-slate-300">
                           <p className="text-xs text-slate-500 mb-1">Apresente este código:</p>
                           <p className="text-xl font-mono font-bold tracking-widest text-slate-800">{r.num_cupom}</p>
                         </div>
                       )}
                     </div>
                   </div>
                 );
               })}
             </div>
             </>
          )}
        </div>
      </main>
    </div>
  );
}

// Estilos CSS auxiliares (Tailwind classes embutidas)
const styles = `
  .input-field { @apply w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none transition-all; }
  .label { @apply block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wide; }
  .btn-primary { @apply bg-indigo-600 text-white font-bold py-2 px-4 rounded hover:bg-indigo-700 transition-colors shadow; }
`;