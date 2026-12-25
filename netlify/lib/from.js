// Who every email from us says it's from. The address comes from EMAIL_FROM in Netlify, the name is always this one.
module.exports = () => 'Sav - Colour Me Neurospicy <' + ((String(process.env.EMAIL_FROM || '').match(/[^\s<>"]+@[^\s<>"]+/) || [])[0] || 'hello@colourmeneurospicy.com.au') + '>';
