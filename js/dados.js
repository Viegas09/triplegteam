/* =========================================================
   DADOS DA TRIPLEG — edite aqui
   A tabela de horários e o agendamento da semana grátis leem
   tudo deste arquivo. Mudou um horário? Mude só aqui.
   ========================================================= */

window.TRIPLEG = {

  /* Número do WhatsApp com DDI e DDD, só números. Ex.: "5511999998888".
     Enquanto estiver vazio, o site mostra a mensagem pronta para copiar. */
  whatsapp: "",

  /* Modo revisão: true mostra em amarelo tudo o que ainda falta preencher.
     false esconde esses pontos e o site fica pronto para o público.
     Também dá para ver a revisão sem mudar nada: abra o site com ?revisao no fim do endereço. */
  revisao: false,

  dias: { seg: "Segunda", ter: "Terça", qua: "Quarta", qui: "Quinta", sex: "Sexta", sab: "Sábado" },

  unidades: [
    {
      id: "itapecerica",
      nome: "Itapecerica da Serra",
      apelido: "Matriz",
      endereco: "Rua Prússia, 55, Parque Paraíso, Itapecerica da Serra, SP",
      enderecoPendente: "confirmar: o folder diz Rua Formosa, 48",
      modalidades: "Jiu-Jitsu, No-Gi, Kids, Muay Thai e Judô",
      instagram: "triplegmatriz",
      mapa: "https://www.google.com/maps/search/?api=1&query=Rua+Pr%C3%BAssia+55+Itapecerica+da+Serra+SP",
      aulas: [
        { turma: "Jiu-Jitsu", publico: "adulto", dias: ["seg", "qua", "sex"], horarios: ["08:00 às 09:30", "18:00 às 19:40", "20:00 às 21:40"] },
        { turma: "Jiu-Jitsu", publico: "adulto", dias: ["sab"], horarios: ["09:00 às 10:30"] },
        { turma: "No-Gi", publico: "adulto", dias: ["ter", "qui"], horarios: ["08:30 às 10:00", "20:30 às 22:00"], dica: "Recomendada para a primeira aula" },
        { turma: "Jiu-Jitsu Kids", publico: "crianca", dias: [], horarios: [], pendente: true },
        { turma: "Judô infantil", publico: "crianca", dias: ["ter", "qui"], horarios: ["18:00 às 19:00"] },
        { turma: "Judô adulto", publico: "adulto", dias: ["ter", "qui"], horarios: ["19:00 às 20:30"] },
        { turma: "Muay Thai", publico: "adulto", dias: ["seg", "qua", "sex"], horarios: ["20:00 às 21:00"] },
        { turma: "Muay Thai", publico: "adulto", dias: ["ter", "qui", "sab"], horarios: ["08:00 às 09:00"] }
      ]
    },
    {
      id: "juquitiba",
      nome: "Juquitiba",
      endereco: "Rua Antônio Pereira da Silva, 166, Juquitiba, SP",
      modalidades: "Jiu-Jitsu adulto, Kids, Teens e Kickboxing",
      instagram: "triplegteamjuquitiba",
      mapa: "https://www.google.com/maps/search/?api=1&query=Rua+Ant%C3%B4nio+Pereira+da+Silva+166+Juquitiba+SP",
      aulas: [
        { turma: "Jiu-Jitsu adulto", publico: "adulto", dias: ["seg", "qua"], horarios: ["20:30 às 22:00"] },
        { turma: "Jiu-Jitsu adulto", publico: "adulto", dias: ["ter", "qui"], horarios: ["09:00 às 10:15", "20:00 às 21:00"] },
        { turma: "Jiu-Jitsu adulto", publico: "adulto", dias: ["sex"], horarios: ["20:30 às 22:00"] },
        { turma: "Kids", publico: "crianca", dias: ["seg", "qua"], horarios: ["19:30 às 20:30"] },
        { turma: "Teens", publico: "crianca", dias: ["ter", "qui"], horarios: ["18:30 às 19:45"] },
        { turma: "Kids e Teens", publico: "crianca", dias: ["sex"], horarios: ["19:00 às 20:30"] },
        { turma: "Kickboxing", publico: "adulto", dias: ["seg", "qua"], horarios: ["18:00 às 19:30"] }
      ]
    },
    {
      id: "embu",
      nome: "Embu das Artes",
      endereco: "Rua Nonoai, 498, Jardim da Luz, Embu das Artes, SP",
      modalidades: "",
      instagram: "triplegteamembu",
      mapa: "https://www.google.com/maps/search/?api=1&query=Rua+Nonoai+498+Jardim+da+Luz+Embu+das+Artes+SP",
      aulas: [
        { turma: "Jiu-Jitsu adulto", publico: "adulto", dias: [], horarios: [], pendente: true },
        { turma: "Kids", publico: "crianca", dias: [], horarios: [], pendente: true }
      ]
    }
  ]
};
