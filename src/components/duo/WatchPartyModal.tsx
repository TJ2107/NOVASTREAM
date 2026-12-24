import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  MessageSquare,
  Send,
  Sparkles,
  Share2,
  Copy,
  Check,
  X,
  User,
  Edit3
} from 'lucide-react';
import { useWatchPartyStore } from '../../store/useWatchPartyStore';
import { useDuoStore } from '../../store/useDuoStore';
import { VideoPlayer } from '../player/VideoPlayer';
import { useAppStore } from '../../store/useAppStore';
import { DuoMediaSelectorModal } from './DuoMediaSelectorModal';
import { ChannelIcon } from './../tv/ChannelIcon';
import { StationIcon } from './../radio/StationIcon';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const presetAvatars = [
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&q=80',
  'https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=150&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&q=80',
  'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=150&q=80'
];

export function WatchPartyModal({ isOpen, onClose }: Props) {
  const {
    roomId,
    roomName,
    currentUser,
    participants,
    sharedMedia,
    isPlaying,
    currentTime,
    messages,
    sendMessage,
    sendReaction,
    syncPlayback,
    createRoom,
    isHost,
    setSharedMedia,
    updateProfile
  } = useWatchPartyStore();

  const { sources } = useAppStore();
  const { activeMedia } = useDuoStore();
  const [inputMessage, setInputMessage] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'friends'>('chat');
  const [showMediaSelector, setShowMediaSelector] = useState(false);
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editName, setEditName] = useState(currentUser?.name || 'Invité');
  const [editAvatar, setEditAvatar] = useState(
    currentUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&q=80'
  );
  const [editStatus, setEditStatus] = useState(currentUser?.statusText || '');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen && !roomId) {
      const defaultLive = sources.find((s) => s.type === 'live');
      const startingMedia = activeMedia || defaultLive || {
        id: 'demo-bbb',
        name: 'Flux Démo HLS',
        title: 'Session Watch Party Live',
        url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        type: 'live',
        group: 'TV en direct'
      };
      createRoom('Soirée Live & Chill', startingMedia);
    }
  }, [isOpen, roomId, createRoom, sources, activeMedia]);

  if (!isOpen) return null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;
    sendMessage(inputMessage.trim());
    setInputMessage('');
  };

  const handleCopyInvite = () => {
    const link = `${window.location.origin}/duo?room=${roomId}`;
    navigator.clipboard?.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const reactions = ['🍿', '🔥', '❤️', '😂', '👏', '😮'];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-2 sm:p-4 lg:p-6 select-none animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-6xl h-[94dvh] sm:h-[90vh] rounded-2xl sm:rounded-3xl glass-strong border border-indigo-500/40 shadow-2xl flex flex-col overflow-hidden bg-[#070714]"
      >
        {/* Top Header Bar */}
        <div className="p-3 sm:p-4 md:px-5 bg-gradient-to-r from-indigo-950/80 via-[#0c0c26] to-purple-950/80 border-b border-indigo-500/20 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-lg shrink-0">
              <Users className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-sm sm:text-lg font-black text-white truncate">{roomName}</h2>
                <span className="hidden xs:inline-block sm:inline-block px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-400/40 text-[9px] sm:text-[10px] font-mono text-cyan-300 font-bold shrink-0">
                  WATCH PARTY
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-white/60 truncate">
                Salon : <span className="text-cyan-300 font-mono font-bold">{roomId}</span> •{' '}
                {participants.filter((p) => p.isOnline).length} en ligne
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyInvite}
              className="h-9 px-2.5 sm:px-3.5 rounded-xl glass hover:bg-white/10 text-white text-xs font-semibold flex items-center gap-1.5 transition"
              title="Inviter des amis"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-cyan-400" />}
              <span className="hidden md:inline">{copiedLink ? 'Copié !' : 'Inviter'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="h-9 px-2.5 sm:px-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
              title="Nouveau Salon"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span className="hidden md:inline">Nouveau Salon</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl glass hover:bg-white/10 text-white/75 hover:text-white transition flex items-center justify-center"
              title="Fermer"
              aria-label="Fermer"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Main Responsive Content: Video Player + Sidebar */}
        <div className="flex-1 flex flex-col lg:grid lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Left Column: Shared Video Player + Compact Info & Reactions */}
          <div className="lg:col-span-8 flex flex-col p-2.5 sm:p-4 bg-black/40 lg:min-h-0 gap-2.5 sm:gap-3 shrink-0 lg:shrink">
            <div className="relative w-full aspect-video lg:aspect-auto lg:flex-1 rounded-xl sm:rounded-2xl overflow-hidden border border-indigo-500/30 bg-black shadow-2xl lg:min-h-0">
              {sharedMedia ? (
                <VideoPlayer
                  src={sharedMedia.url}
                  title={sharedMedia.title}
                  poster={sharedMedia.poster || sharedMedia.logo}
                  initialTime={currentTime}
                  autoPlay={isPlaying}
                  onProgress={(time) => {
                    if (Math.abs(time - currentTime) > 3) {
                      syncPlayback(isPlaying, time);
                    }
                  }}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-white/50 text-xs">
                  Aucun média sélectionné pour le salon
                </div>
              )}
            </div>

            {/* Now Playing + Reactions Strip (never overlaps video controls on mobile) */}
            <div className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl glass-strong border border-white/10 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {sharedMedia?.type === 'radio' ? (
                  <StationIcon station={sharedMedia} size="sm" />
                ) : sharedMedia ? (
                  <ChannelIcon channel={sharedMedia} size="sm" />
                ) : null}
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] text-indigo-300 font-mono font-bold block truncate">
                    EN COURS DE DIFFUSION
                  </span>
                  <span className="text-xs sm:text-sm font-black text-white truncate block">
                    {sharedMedia?.title || 'Flux en direct'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <div className="flex items-center gap-1 bg-black/50 border border-white/10 rounded-xl p-1">
                  {reactions.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => sendReaction(emoji)}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg hover:bg-white/15 active:scale-90 flex items-center justify-center text-sm sm:text-base transition"
                      title={`Envoyer ${emoji}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                {isHost && (
                  <button
                    type="button"
                    onClick={() => setShowMediaSelector(true)}
                    className="h-9 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold whitespace-nowrap"
                  >
                    Changer média
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Live Chat & Participants List */}
          <div className="lg:col-span-4 flex-1 flex flex-col border-t lg:border-t-0 lg:border-l border-indigo-500/20 bg-[#09091c] min-h-0">
            {/* Tabs for Sidebar */}
            <div className="flex border-b border-white/10 p-2 gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`flex-1 h-9 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  activeTab === 'chat'
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
                    : 'glass text-white/70 hover:text-white'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-cyan-300" />
                <span>Chat en direct</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('friends')}
                className={`flex-1 h-9 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  activeTab === 'friends'
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
                    : 'glass text-white/70 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-indigo-300" />
                <span>Amis ({participants.length})</span>
              </button>
            </div>

            {/* TAB: CHAT MESSAGES */}
            {activeTab === 'chat' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
                  {messages.map((msg) => (
                    <div key={msg.id} className="flex items-start gap-2.5 text-xs">
                      <img
                        src={msg.avatar}
                        alt={msg.senderName}
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-white/20 flex-shrink-0 mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-bold text-cyan-300 truncate">{msg.senderName}</span>
                          <span className="text-[10px] text-white/40 font-mono shrink-0">{msg.timeFormatted}</span>
                        </div>
                        <div
                          className={`mt-1 p-2 sm:p-2.5 rounded-xl break-words ${
                            msg.reaction
                              ? 'bg-indigo-950/80 border border-indigo-400/40 text-amber-300 font-bold text-sm'
                              : 'bg-white/5 border border-white/5 text-white/90'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input Form */}
                <form onSubmit={handleSend} className="p-2.5 sm:p-3 border-t border-white/10 bg-black/40 flex items-center gap-2 shrink-0">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Discutez avec vos amis..."
                    className="flex-1 h-10 px-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-white/40 focus:outline-none focus:border-cyan-400 transition min-w-0"
                  />
                  <button
                    type="submit"
                    className="w-10 h-10 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold transition flex items-center justify-center shadow-lg shrink-0"
                    title="Envoyer"
                    aria-label="Envoyer le message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}

            {/* TAB: FRIENDS LIST */}
            {activeTab === 'friends' && (
              <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-950/80 to-purple-950/80 border border-indigo-500/30 flex items-center justify-between gap-2.5 shadow-lg">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.name}
                      className="w-10 h-10 rounded-full object-cover border-2 border-cyan-400 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-white text-xs truncate">{currentUser.name}</span>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shrink-0">
                          {isHost ? 'Hôte' : 'Invité'}
                        </span>
                      </div>
                      <span className="text-[10px] text-white/60 truncate block">
                        {currentUser.statusText || 'Prêt pour le live'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditName(currentUser.name);
                      setEditAvatar(currentUser.avatar);
                      setEditStatus(currentUser.statusText || '');
                      setShowProfileModal(true);
                    }}
                    className="h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1 transition border border-white/10 shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Modifier</span>
                  </button>
                </div>

                <div className="text-[11px] font-bold text-white/80">
                  Amis connectés ({participants.length}) :
                </div>

                <div className="space-y-2">
                  {participants.map((friend) => (
                    <div key={friend.id} className="p-2.5 rounded-2xl glass border border-white/10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={friend.avatar}
                            alt={friend.name}
                            className="w-9 h-9 rounded-full object-cover border border-white/20"
                          />
                          <span
                            className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-black ${
                              friend.isOnline ? 'bg-emerald-400' : 'bg-gray-400'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-white text-xs block truncate">{friend.name}</span>
                          <span className="text-[10px] text-white/50 truncate block">{friend.statusText || 'En ligne'}</span>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold shrink-0 ${
                          friend.role === 'host'
                            ? 'bg-indigo-950 text-indigo-300 border border-indigo-400/40'
                            : 'bg-white/5 text-white/60'
                        }`}
                      >
                        {friend.role === 'host' ? 'Hôte' : 'Invité'}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="w-full h-10 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-black font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg transition"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Inviter d'autres amis (Copier lien)</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* PROFILE CUSTOMIZATION MODAL */}
        {showProfileModal && (
          <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-lg flex items-center justify-center p-3 sm:p-4">
            <div className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-2xl sm:rounded-3xl glass-strong border border-cyan-500/40 p-5 sm:p-6 space-y-4 shadow-2xl animate-fade-in">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-white truncate">Personnaliser votre profil</h3>
                    <p className="text-[11px] text-white/60 truncate">Modifiez votre pseudo, avatar ou statut</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="p-2 rounded-xl glass hover:bg-white/10 text-white/70 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col items-center justify-center space-y-3 py-1">
                <div className="relative">
                  <img
                    src={editAvatar}
                    alt="Aperçu"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-cyan-400 shadow-xl"
                  />
                  <span className="absolute bottom-0 right-0 p-1 rounded-full bg-cyan-500 text-black shadow">
                    <Check className="w-3 h-3 font-bold" />
                  </span>
                </div>

                <div className="space-y-1.5 w-full">
                  <span className="text-[11px] text-white/60 font-medium block text-left">Choisir un avatar :</span>
                  <div className="grid grid-cols-6 gap-2">
                    {presetAvatars.map((url) => (
                      <img
                        key={url}
                        src={url}
                        alt="Avatar"
                        onClick={() => setEditAvatar(url)}
                        className={`w-10 h-10 rounded-full object-cover cursor-pointer transition border-2 mx-auto ${
                          editAvatar === url
                            ? 'border-cyan-400 scale-105 shadow-md'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-white/80 font-bold">Votre Pseudo</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Votre nom dans le salon"
                    className="w-full h-10 px-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400 transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-white/80 font-bold">URL de l'Avatar (Optionnel)</label>
                  <input
                    type="text"
                    value={editAvatar}
                    onChange={(e) => setEditAvatar(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400 transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-white/80 font-bold">Statut / Humeur</label>
                  <input
                    type="text"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    placeholder="Ex: Prêt pour le live !"
                    className="w-full h-10 px-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400 transition"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="h-9 px-4 rounded-xl glass hover:bg-white/10 text-xs text-white/75 font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateProfile(editName, editAvatar, editStatus);
                    setShowProfileModal(false);
                  }}
                  className="h-9 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-black font-extrabold text-xs shadow-lg transition"
                >
                  Enregistrer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Full Media & Web Sites Selector Modal */}
        <DuoMediaSelectorModal
          isOpen={showMediaSelector}
          onClose={() => setShowMediaSelector(false)}
          onSelectMedia={(item) => {
            setSharedMedia(item);
            setShowMediaSelector(false);
          }}
          title="Changer le programme de la Watch Party"
          activeMediaId={sharedMedia?.id}
        />

        {/* Create New Watch Party Modal */}
        {showCreateModal && (
          <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-lg flex items-center justify-center p-3 sm:p-4">
            <div className="w-full max-w-md rounded-2xl sm:rounded-3xl glass-strong border border-indigo-500/40 p-5 sm:p-6 space-y-4 shadow-2xl">
              <h3 className="text-lg sm:text-xl font-black text-white">Créer un Salon Watch Party</h3>
              <p className="text-xs text-white/60">
                Donnez un nom à votre session live pour inviter vos amis.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs text-white/80 font-bold">Nom du Salon</label>
                <input
                  type="text"
                  value={newRoomTitle}
                  onChange={(e) => setNewRoomTitle(e.target.value)}
                  placeholder="Ex: Soirée Match & Chill"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-white/40 focus:outline-none focus:border-cyan-400 transition"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="h-9 px-4 rounded-xl glass hover:bg-white/10 text-xs text-white/75 font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (newRoomTitle.trim()) {
                      createRoom(newRoomTitle.trim(), sharedMedia || undefined);
                      setShowCreateModal(false);
                      setNewRoomTitle('');
                    }
                  }}
                  className="h-9 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-lg"
                >
                  Créer le salon
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
