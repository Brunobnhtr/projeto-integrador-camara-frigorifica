/* Progresso (0..1) da energia em cada fio durante a narração. Fica fora da
   store de propósito: muda 60 vezes por segundo e só a cena lê, dentro do
   useFrame — não precisa re-renderizar o React. */
export const PROGRESSO = new Map();
