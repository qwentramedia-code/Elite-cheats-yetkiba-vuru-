require('dotenv').config();
const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, InteractionType, Events } = require('discord.js');
const express = require('express');
const app = express();

// 7/24 Web Server
app.get('/', (req, res) => res.send('Bot çalışıyor!'));
app.listen(process.env.PORT || 3000, () => console.log('🌐 Web sunucusu aktif'));

// Discord Client
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Kanal ID'leri
const YETKILI_BASVURU_KANAL = '1434598070716465213';
const SONUC_KANAL = '1434979645006155917';

// Ready
client.once(Events.ClientReady, c => console.log(`${c.user.tag} aktif!`));

// Slash komut işlemleri
client.on('interactionCreate', async interaction => {

    // /başvuru komutu
    if(interaction.isChatInputCommand() && interaction.commandName === 'başvuru') {
        const button = new ButtonBuilder()
            .setCustomId('basvuru_buton')
            .setLabel('Yetkili Başvurusu')
            .setStyle(ButtonStyle.Primary);

        const row = new ActionRowBuilder().addComponents(button);
        await interaction.reply({ content: 'Başvurmak için butona basın.', components: [row] });
    }

    // Butonlar
    else if(interaction.isButton()) {

        // Başvuru butonu → Modal aç
        if(interaction.customId === 'basvuru_buton') {
            const modal = new ModalBuilder()
                .setCustomId('basvuru_modal')
                .setTitle('Yetkili Başvuru');

            modal.addComponents(
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder().setCustomId('isim').setLabel('İsim').setStyle(TextInputStyle.Short).setRequired(true)
                ),
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder().setCustomId('yas').setLabel('Yaş').setStyle(TextInputStyle.Short).setRequired(true)
                ),
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder().setCustomId('aktiflik').setLabel('Aktiflik').setStyle(TextInputStyle.Paragraph).setRequired(true)
                ),
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder().setCustomId('deneyim').setLabel('Deneyim').setStyle(TextInputStyle.Paragraph).setRequired(true)
                ),
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder().setCustomId('neden').setLabel('Neden biz?').setStyle(TextInputStyle.Paragraph).setRequired(true)
                )
            );

            await interaction.showModal(modal);
        }

        // Kabul / Reddet butonları
        else if(interaction.customId.startsWith('kabul_') || interaction.customId.startsWith('reddet_')) {

            const [action, targetId, messageId] = interaction.customId.split('_');

            // Kabul
            if(action === 'kabul') {
                await interaction.deferUpdate(); // interaction'ı hemen yanıtla
                const sonucKanal = await client.channels.fetch(SONUC_KANAL);
                await sonucKanal.send(`<@${targetId}> başvurunuz onaylanmıştır! Aramıza hoş geldin. Onaylayan yetkili: <@${interaction.user.id}>`);
                const msg = await client.channels.fetch(YETKILI_BASVURU_KANAL).then(c => c.messages.fetch(messageId));
                if(msg) msg.edit({ components: [] });
            }

            // Reddet → Modal aç (deferUpdate yok)
            else if(action === 'reddet') {
                const modal = new ModalBuilder()
                    .setCustomId(`reddetModal_${targetId}_${messageId}`)
                    .setTitle('Reddetme Sebebi');

                modal.addComponents(
                    new ActionRowBuilder().addComponents(
                        new TextInputBuilder()
                            .setCustomId('sebep')
                            .setLabel('Reddetme sebebi')
                            .setStyle(TextInputStyle.Paragraph)
                            .setRequired(true)
                    )
                );

                await interaction.showModal(modal);
            }
        }
    }

    // Modal submit
    else if(interaction.type === InteractionType.ModalSubmit) {

        // Başvuru modal
        if(interaction.customId === 'basvuru_modal') {
            const isim = interaction.fields.getTextInputValue('isim');
            const yas = interaction.fields.getTextInputValue('yas');
            const aktiflik = interaction.fields.getTextInputValue('aktiflik');
            const deneyim = interaction.fields.getTextInputValue('deneyim');
            const neden = interaction.fields.getTextInputValue('neden');

            await interaction.reply({ content: 'Başvurunuz yetkililere iletildi!', ephemeral: true });

            const kanal = await client.channels.fetch(YETKILI_BASVURU_KANAL);
            const msg = await kanal.send({
                content: `Yeni başvuru!\nBaşvuran: <@${interaction.user.id}>\nİsim: ${isim}\nYaş: ${yas}\nAktiflik: ${aktiflik}\nDeneyim: ${deneyim}\nNeden biz: ${neden}`,
                components: [
                    new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId(`kabul_${interaction.user.id}_msg`).setLabel('Kabul Et').setStyle(ButtonStyle.Success),
                        new ButtonBuilder().setCustomId(`reddet_${interaction.user.id}_msg`).setLabel('Reddet').setStyle(ButtonStyle.Danger)
                    )
                ]
            });

            // Butonlara gerçek messageId ekle
            const updatedRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder().setCustomId(`kabul_${interaction.user.id}_${msg.id}`).setLabel('Kabul Et').setStyle(ButtonStyle.Success),
                    new ButtonBuilder().setCustomId(`reddet_${interaction.user.id}_${msg.id}`).setLabel('Reddet').setStyle(ButtonStyle.Danger)
                );
            await msg.edit({ components: [updatedRow] });
        }

        // Reddet modal
        else if(interaction.customId.startsWith('reddetModal_')) {
            const parts = interaction.customId.split('_');
            const targetId = parts[1];
            const messageId = parts[2];
            const sebep = interaction.fields.getTextInputValue('sebep');
            const sonucKanal = await client.channels.fetch(SONUC_KANAL);

            await sonucKanal.send(`<@${targetId}> başvurunuz reddedilmiştir. Sebep: ${sebep}\nReddeden yetkili: <@${interaction.user.id}>`);
            await interaction.reply({ content: 'Başvuru reddedildi!', ephemeral: true });

            const msg = await client.channels.fetch(YETKILI_BASVURU_KANAL).then(c => c.messages.fetch(messageId));
            if(msg) msg.edit({ components: [] });
        }
    }
});

// Bot login
client.login(process.env.DISCORD_TOKEN);



