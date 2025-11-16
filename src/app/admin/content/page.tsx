
'use client';

import { useState, useMemo, isValidElement, ComponentType } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, addDoc, orderBy, query } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, Trash2, Edit, FileText, Upload, ChevronsUpDown, Check } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/use-translation';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';


const iconList = [
  "Accessibility", "Activity", "Airplay", "AirVent", "AlarmCheck", "AlarmClock", "AlarmClockOff", "AlarmMinus", "AlarmPlus", "Album", "AlertCircle", "AlertOctagon", "AlertTriangle", "AlignCenter", "AlignCenterHorizontal", "AlignCenterVertical", "AlignEndHorizontal", "AlignEndVertical", "AlignHorizontalDistributeCenter", "AlignHorizontalDistributeEnd", "AlignHorizontalDistributeStart", "AlignHorizontalJustifyCenter", "AlignHorizontalJustifyEnd", "AlignHorizontalJustifyStart", "AlignHorizontalSpaceAround", "AlignHorizontalSpaceBetween", "AlignJustify", "AlignLeft", "AlignRight", "AlignStartHorizontal", "AlignStartVertical", "AlignVerticalDistributeCenter", "AlignVerticalDistributeEnd", "AlignVerticalDistributeStart", "AlignVerticalJustifyCenter", "AlignVerticalJustifyEnd", "AlignVerticalJustifyStart", "AlignVerticalSpaceAround", "AlignVerticalSpaceBetween", "Anchor", "Angry", "Annoyed", "Aperture", "Apple", "Archive", "ArchiveRestore", "Armchair", "ArrowBigDown", "ArrowBigLeft", "ArrowBigRight", "ArrowBigUp", "ArrowDown", "ArrowDownCircle", "ArrowDownLeft", "ArrowDownRight", "ArrowLeft", "ArrowLeftCircle", "ArrowLeftRight", "ArrowRight", "ArrowRightCircle", "ArrowRightLeft", "ArrowUp", "ArrowUpCircle", "ArrowUpDown", "ArrowUpLeft", "ArrowUpRight", "Asterisk", "AtSign", "Award", "Axe", "Axis3d", "Baby", "Backpack", "BaggageClaim", "Banana", "Banknote", "Barcode", "Baseline", "Bath", "Battery", "BatteryCharging", "BatteryFull", "BatteryLow", "BatteryMedium", "BatteryWarning", "Beaker", "Bean", "Bed", "BedDouble", "BedSingle", "Beer", "Bell", "BellMinus", "BellOff", "BellPlus", "BellRing", "Bike", "Binary", "Bird", "Bitcoin", "Blinds", "Bluetooth", "BluetoothConnected", "BluetoothOff", "BluetoothSearching", "Bold", "Bomb", "Bone", "Book", "BookCopy", "BookDown", "BookKey", "BookLock", "BookMarked", "BookMinus", "BookOpen", "BookOpenCheck", "BookPlus", "BookTemplate", "BookUp", "BookX", "Bookmark", "BookmarkMinus", "BookmarkPlus", "Bot", "Box", "BoxSelect", "Boxes", "Brain", "BrainCircuit", "BrainCog", "Briefcase", "Brush", "Bug", "Building", "Building2", "Bus", "Cake", "Calculator", "Calendar", "CalendarCheck", "CalendarCheck2", "CalendarClock", "CalendarDays", "CalendarHeart", "CalendarMinus", "CalendarOff", "CalendarPlus", "CalendarRange", "CalendarSearch", "CalendarX", "CalendarX2", "Camera", "CameraOff", "Car", "Carrot", "CaseLower", "CaseUpper", "Cast", "Castle", "Cat", "Check", "CheckCircle", "CheckCircle2", "CheckSquare", "ChevronDown", "ChevronDownSquare", "ChevronLeft", "ChevronLeftSquare", "ChevronRight", "ChevronRightSquare", "ChevronUp", "ChevronUpSquare", "ChevronsDown", "ChevronsDownUp", "ChevronsLeft", "ChevronsLeftRight", "ChevronsRight", "ChevronsRightLeft", "ChevronsUp", "ChevronsUpDown", "Chrome", "Church", "Circle", "CircleDot", "CircleEllipsis", "CircleEqual", "CircleOff", "CircleSlash", "CircuitBoard", "Citrus", "Clapperboard", "Clipboard", "ClipboardCheck", "ClipboardCopy", "ClipboardEdit", "ClipboardList", "ClipboardPaste", "ClipboardSignature", "ClipboardType", "ClipboardX", "Clock", "Clock1", "Clock10", "Clock11", "Clock12", "Clock2", "Clock3", "Clock4", "Clock5", "Clock6", "Clock7", "Clock8", "Clock9", "Cloud", "CloudCog", "CloudDrizzle", "CloudFog", "CloudHail", "CloudLightning", "CloudMoon", "CloudMoonRain", "CloudOff", "CloudRain", "CloudRainWind", "CloudSnow", "CloudSun", "CloudSunRain", "Cloudy", "Clover", "Code", "Code2", "Codepen", "Codesandbox", "Coffee", "Cog", "Coins", "Columns", "Command", "Compass", "Component", "ConciergeBell", "Construction", "Contact", "Contact2", "Contrast", "Cookie", "Copy", "Copyleft", "Copyright", "CornerDownLeft", "CornerDownRight", "CornerLeftDown", "CornerLeftUp", "CornerRightDown", "CornerRightUp", "CornerUpLeft", "CornerUpRight", "Cpu", "CreativeCommons", "CreditCard", "Croissant", "Crop", "Cross", "Crosshair", "Crown", "CupSoda", "Currency", "Database", "DatabaseBackup", "Delete", "Diamond", "Dice1", "Dice2", "Dice3", "Dice4", "Dice5", "Dice6", "Dices", "Diff", "Disc", "Disc2", "Divide", "DivideCircle", "DivideSquare", "Dna", "DnaOff", "Dog", "DollarSign", "DoorClosed", "DoorOpen", "Download", "DownloadCloud", "Dribbble", "Droplet", "Droplets", "Drumstick", "Dumbbell", "Ear", "EarOff", "Edit", "Edit2", "Edit3", "Egg", "EggFried", "EggOff", "Equal", "EqualNot", "Eraser", "Euro", "Expand", "ExternalLink", "Eye", "EyeOff", "Facebook", "Factory", "Fan", "FastForward", "Feather", "Figma", "File", "FileArchive", "FileAudio", "FileAudio2", "FileAxis3d", "FileBadge", "FileBadge2", "FileBarChart", "FileBarChart2", "FileBox", "FileCheck", "FileCheck2", "FileClock", "FileCode", "FileCode2", "FileCog", "FileCog2", "FileDiff", "FileDigit", "FileDown", "FileEdit", "FileHeart", "FileImage", "FileInput", "FileJson", "FileJson2", "FileKey", "FileKey2", "FileLock", "FileLock2", "FileMinus", "FileMinus2", "FileOutput", "FilePlus", "FilePlus2", "FileQuestion", "FileScan", "FileSearch", "FileSearch2", "FileSignature", "FileSpreadsheet", "FileSymlink", "FileTerminal", "FileText", "FileType", "FileType2", "FileUp", "FileVideo", "FileVideo2", "FileVolume", "FileVolume2", "FileWarning", "FileX", "FileX2", "Files", "Film", "Filter", "FilterX", "Fingerprint", "Fish", "Flag", "FlagOff", "FlagTriangleLeft", "FlagTriangleRight", "Flame", "Flashlight", "FlashlightOff", "FlaskConical", "FlaskConicalOff", "FlaskRound", "FlipHorizontal", "FlipHorizontal2", "FlipVertical", "FlipVertical2", "Flower", "Flower2", "Focus", "FoldHorizontal", "FoldVertical", "Folder", "FolderArchive", "FolderCheck", "FolderClock", "FolderClosed", "FolderCog", "FolderCog2", "FolderDown", "FolderEdit", "FolderHeart", "FolderInput", "FolderKey", "FolderLock", "FolderMinus", "FolderOpen", "FolderOutput", "FolderPlus", "FolderRoot", "FolderSearch", "FolderSearch2", "FolderSymlink", "FolderTree", "FolderUp", "FolderX", "Folders", "Footprints", "Forklift", "FormInput", "Forward", "Frame", "Framer", "Frown", "Fuel", "FunctionSquare", "Gamepad", "Gamepad2", "Gauge", "Gavel", "Gem", "Ghost", "Gift", "GitBranch", "GitBranchPlus", "GitCommit", "GitCompare", "GitFork", "GitMerge", "GitPullRequest", "GitPullRequestClosed", "GitPullRequestDraft", "Github", "Gitlab", "GlassWater", "Glasses", "Globe", "Globe2", "Grab", "GraduationCap", "Grape", "Grid", "Grip", "GripHorizontal", "GripVertical", "Hammer", "Hand", "HandMetal", "HardDrive", "HardHat", "Hash", "Haze", "Heading", "Heading1", "Heading2", "Heading3", "Heading4", "Heading5", "Heading6", "Headphones", "Heart", "HeartCrack", "HeartHandshake", "HeartOff", "HeartPulse", "HelpCircle", "HelpingHand", "Hexagon", "Highlighter", "History", "Home", "Hop", "HopOff", "Hotel", "Hourglass", "IceCream", "IceCream2", "Image", "ImageMinus", "ImageOff", "ImagePlus", "Import", "Inbox", "Indent", "IndianRupee", "Infinity", "Info", "Inspect", "Instagram", "Italic", "JapaneseYen", "Joystick", "Key", "Keyboard", "Landmark", "Languages", "Laptop", "Laptop2", "Lasso", "LassoSelect", "Laugh", "Layers", "Layout", "LayoutDashboard", "LayoutGrid", "LayoutList", "LayoutTemplate", "Library", "LifeBuoy", "Lightbulb", "LightbulbOff", "Link", "Link2", "Link2Off", "Linkedin", "List", "ListChecks", "ListEnd", "ListMinus", "ListOrdered", "ListPlus", "ListStart", "ListVideo", "ListX", "Loader", "Loader2", "Locate", "LocateFixed", "LocateOff", "Lock", "LogIn", "LogOut", "Luggage", "Magnet", "Mail", "MailCheck", "MailMinus", "MailOpen", "MailPlus", "MailQuestion", "MailSearch", "MailWarning", "MailX", "Mailbox", "Mails", "Map", "MapPin", "MapPinOff", "Martini", "Maximize", "Maximize2", "Medal", "Megaphone", "MegaphoneOff", "Meh", "Menu", "MessageCircle", "MessageSquare", "MessageSquareDashed", "MessageSquarePlus", "MessagesSquare", "Mic", "Mic2", "MicOff", "Microscope", "Microwave", "Milestone", "Minimize", "Minimize2", "Minus", "MinusCircle", "MinusSquare", "Monitor", "MonitorOff", "MonitorSmartphone", "MonitorSpeaker", "Moon", "MoreHorizontal", "MoreVertical", "Mountain", "MountainSnow", "Mouse", "MousePointer", "MousePointer2", "MousePointerClick", "Move", "Move3d", "MoveDiagonal", "MoveDiagonal2", "MoveHorizontal", "MoveVertical", "Music", "Music2", "Music3", "Music4", "Navigation", "Navigation2", "Navigation2Off", "NavigationOff", "Network", "Newspaper", "Nfc", "Nut", "NutOff", "Octagon", "Option", "Orbit", "Outdent", "Package", "Package2", "PackageCheck", "PackageMinus", "PackageOpen", "PackagePlus", "PackageSearch", "PackageX", "PaintBucket", "Paintbrush", "Paintbrush2", "Palette", "Palmtree", "PanelBottom", "PanelBottomClose", "PanelBottomOpen", "PanelLeft", "PanelLeftClose", "PanelLeftOpen", "PanelRight", "PanelRightClose", "PanelRightOpen", "PanelTop", "PanelTopClose", "PanelTopOpen", "Paperclip", "Parentheses", "ParkingCircle", "ParkingCircleOff", "ParkingSquare", "ParkingSquareOff", "PartyPopper", "Pause", "PauseCircle", "PauseOctagon", "Pen", "PenTool", "Pencil", "Percent", "PersonStanding", "Phone", "PhoneCall", "PhoneForwarded", "PhoneIncoming", "PhoneMissed", "PhoneOff", "PhoneOutgoing", "PhoneVibrate", "PictureInPicture", "PictureInPicture2", "PieChart", "PiggyBank", "Pin", "PinOff", "Pipette", "Pizza", "Plane", "Play", "PlayCircle", "Plug", "Plug2", "PlugZap", "PlugZap2", "Plus", "PlusCircle", "PlusSquare", "Pocket", "Podcast", "Pointer", "PoundSterling", "Power", "PowerOff", "Printer", "Puzzle", "QrCode", "Quote", "Rabbit", "Radar", "Radiation", "Radio", "RadioReceiver", "RadioTower", "Rat", "Receipt", "RectangleHorizontal", "RectangleVertical", "Recycle", "Redo", "Redo2", "RefreshCcw", "RefreshCw", "Refrigerator", "Regex", "RemoveFormatting", "Repeat", "Repeat1", "Repeat2", "Replace", "Reply", "ReplyAll", "Rewind", "Rocket", "RockingChair", "Rotate3d", "RotateCcw", "RotateCw", "Router", "Rows", "Rss", "Ruler", "RussianRuble", "Sailboat", "Salad", "Sandwich", "Satellite", "SatelliteDish", "Save", "SaveAll", "Scale", "Scale3d", "Scaling", "Scan", "ScanFace", "ScanLine", "School", "School2", "Scissors", "ScreenShare", "ScreenShareOff", "Scroll", "Search", "Send", "SeparatorHorizontal", "SeparatorVertical", "Server", "ServerCog", "ServerCrash", "ServerOff", "Settings", "Settings2", "Share", "Share2", "Sheet", "Shield", "ShieldAlert", "ShieldCheck", "ShieldClose", "ShieldOff", "ShieldQuestion", "Ship", "Shirt", "ShoppingBag", "ShoppingCart", "Shovel", "ShowerHead", "Shrink", "Shrub", "Shuffle", "Sidebar", "SidebarClose", "SidebarOpen", "Sigma", "Signal", "SignalHigh", "SignalLow", "SignalMedium", "SignalZero", "Siren", "SkipBack", "SkipForward", "Skull", "Slack", "Slice", "Sliders", "SlidersHorizontal", "Smartphone", "SmartphoneCharging", "SmartphoneNfc", "Smile", "SmilePlus", "Snowflake", "Sofa", "Soup", "Space", "Speaker", "Sprout", "Square", "SquareDot", "SquareEqual", "SquareSlash", "SquareStack", "Squirrel", "Star", "StarHalf", "StarOff", "StepBack", "StepForward", "Stethoscope", "Sticker", "StickyNote", "StopCircle", "Store", "StretchHorizontal", "StretchVertical", "Strikethrough", "Subscript", "Subtitles", "Sun", "SunDim", "SunMedium", "SunMoon", "SunSnow", "Sunrise", "Sunset", "Superscript", "SwissFranc", "SwitchCamera", "Sword", "Swords", "Syringe", "Table", "Table2", "TableProperties", "Tablet", "Tablets", "Tag", "Tags", "Target", "Tent", "Terminal", "TerminalSquare", "TestTube", "TestTube2", "TestTubes", "Text", "TextCursor", "TextCursorInput", "TextSelect", "Thermometer", "ThermometerSnowflake", "ThermometerSun", "ThumbsDown", "ThumbsUp", "Ticket", "Timer", "TimerOff", "TimerReset", "ToggleLeft", "ToggleRight", "Tornado", "TowerControl", "ToyBrick", "Train", "Trash", "Trash2", "TreeDeciduous", "TreePine", "Trees", "Trello", "TrendingDown", "TrendingUp", "Triangle", "TriangleRight", "Trophy", "Truck", "Tv", "Tv2", "Twitch", "Twitter", "Type", "Umbrella", "Underline", "Undo", "Undo2", "UnfoldHorizontal", "UnfoldVertical", "Unlink", "Unlink2", "Unlock", "Upload", "UploadCloud", "Usb", "User", "User2", "UserCheck", "UserCheck2", "UserCircle", "UserCircle2", "UserCog", "UserCog2", "UserMinus", "UserMinus2", "UserPlus", "UserPlus2", "UserSquare", "UserSquare2", "UserX", "UserX2", "Users", "Users2", "Utensils", "UtensilsCrossed", "UtilityPole", "Vegan", "VenetianMask", "Verified", "Vibrate", "VibrateOff", "Video", "VideoOff", "View", "Voicemail", "Volume", "Volume1", "Volume2", "VolumeX", "Vote", "Wallet", "Wallpaper", "Wand", "Wand2", "Warehouse", "Watch", "Waves", "Webcam", "Webhook", "Wheat", "WheatOff", "WholeWord", "Wifi", "WifiOff", "Wind", "Wine", "WineOff", "Workflow", "WrapText", "Wrench", "X", "XCircle", "XOctagon", "XSquare", "Youtube", "Zap", "ZapOff", "ZoomIn", "ZoomOut"
];

const IconPicker = ({ value, onChange, onOpenChange }: { value?: string, onChange: (value: string) => void, onOpenChange: (open: boolean) => void }) => {
    const { t } = useTranslation('admin');
    const [open, setOpen] = useState(false);
    // @ts-ignore
    const SelectedIcon = (value && LucideIcons[value]) ? LucideIcons[value] as React.ElementType : null;

    return (
        <Popover open={open} onOpenChange={(isOpen) => {setOpen(isOpen); onOpenChange(isOpen);}}>
            <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between">
                    <div className="flex items-center gap-2">
                        {SelectedIcon ? <SelectedIcon className="h-4 w-4" /> : null}
                        {value || "Select icon..."}
                    </div>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <Command>
                    <CommandInput placeholder="Search icons..." />
                    <CommandList>
                        <CommandEmpty>No icon found.</CommandEmpty>
                        <CommandGroup>
                            {iconList.map((iconName) => {
                                // @ts-ignore
                                const Icon = LucideIcons[iconName] as React.ElementType;
                                return (
                                    <CommandItem
                                        key={iconName}
                                        value={iconName}
                                        onSelect={(currentValue) => {
                                            onChange(currentValue === value ? '' : currentValue);
                                            setOpen(false);
                                            onOpenChange(false);
                                        }}
                                    >
                                        <Check className={cn("mr-2 h-4 w-4", value === iconName ? "opacity-100" : "opacity-0")} />
                                        <Icon className="mr-2 h-4 w-4" />
                                        {iconName}
                                    </CommandItem>
                                );
                            })}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}


// Schemas
const sectionSchema = z.object({
  name: z.string().min(2),
  description: z.string().min(10),
  icon: z.string().min(2),
  order: z.coerce.number(),
});

const articleSchema = z.object({
  title: z.string().min(3),
  content: z.string().min(10),
  order: z.coerce.number(),
  fileId: z.string().optional(),
});


// Article Form
function ArticleForm({ article, sectionId, onFormSubmit }: { article?: any, sectionId: string, onFormSubmit: () => void }) {
  const { t } = useTranslation('admin');
  const firestore = useFirestore();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const isEditMode = !!article;

  const form = useForm<z.infer<typeof articleSchema>>({
    resolver: zodResolver(articleSchema),
    defaultValues: article || { title: '', content: '', order: 0 },
  });

  async function onSubmit(values: z.infer<typeof articleSchema>) {
    if (!firestore) return;
    setLoading(true);
    try {
      const collectionPath = `reference_sections/${sectionId}/articles`;
      if (isEditMode) {
        await setDoc(doc(firestore, collectionPath, article.id), values);
        toast({ title: t('content.toast.articleUpdated') });
      } else {
        const id = values.title.toLowerCase().replace(/\s+/g, '-');
        await setDoc(doc(firestore, collectionPath, id), { ...values, id, sectionId });
        toast({ title: t('content.toast.articleCreated') });
      }
      onFormSubmit();
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Error', description: e.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="title" render={({ field }) => (
          <FormItem><FormLabel>{t('content.articleTitle')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="content" render={({ field }) => (
          <FormItem><FormLabel>{t('content.articleContent')}</FormLabel><FormControl><Textarea rows={8} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="order" render={({ field }) => (
          <FormItem><FormLabel>{t('content.order')}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="space-y-2">
            <FormLabel>{t('content.attachFile')}</FormLabel>
            <Button type="button" variant="outline" className="w-full"><Upload className="mr-2"/> {t('content.uploadFile')}</Button>
            <p className="text-xs text-muted-foreground">{t('content.uploadFileDesc')}</p>
        </div>
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : isEditMode ? t('content.saveChanges') : t('content.createArticle')}
        </Button>
      </form>
    </Form>
  );
}


// Section Form
function SectionForm({ section, onFormSubmit }: { section?: any, onFormSubmit: () => void }) {
  const { t } = useTranslation('admin');
  const firestore = useFirestore();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const isEditMode = !!section;

  const form = useForm<z.infer<typeof sectionSchema>>({
    resolver: zodResolver(sectionSchema),
    defaultValues: section || { name: '', description: '', icon: 'FileText', order: 0 },
  });

  async function onSubmit(values: z.infer<typeof sectionSchema>) {
    if (!firestore) return;
    setLoading(true);
    try {
      const id = values.name.toLowerCase().replace(/\s+/g, '-');
      const docRef = doc(firestore, 'reference_sections', isEditMode ? section.id : id);
      await setDoc(docRef, { ...values, id: isEditMode ? section.id : id });
      toast({ title: isEditMode ? t('content.toast.sectionUpdated') : t('content.toast.sectionCreated') });
      onFormSubmit();
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Error', description: e.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>{t('content.sectionName')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem><FormLabel>{t('content.sectionDescription')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="icon" render={({ field }) => (
          <FormItem><FormLabel>{t('content.iconName')}</FormLabel>
            <FormControl>
                <IconPicker 
                    value={field.value} 
                    onChange={field.onChange}
                    onOpenChange={setIsIconPickerOpen}
                />
            </FormControl>
          <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="order" render={({ field }) => (
          <FormItem><FormLabel>{t('content.order')}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <Button type="submit" disabled={loading || isIconPickerOpen} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : isEditMode ? t('content.saveChanges') : t('content.createSection')}
        </Button>
      </form>
    </Form>
  );
}

// Section Item
function SectionItem({ section }: { section: any }) {
  const firestore = useFirestore();
  const { t } = useTranslation('admin');
  const { toast } = useToast();

  const articlesQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, `reference_sections/${section.id}/articles`), orderBy('order')) : null
  , [firestore, section.id]);
  const { data: articles, isLoading: articlesLoading } = useCollection(articlesQuery);
  
  const [isSectionFormOpen, setSectionFormOpen] = useState(false);
  const [isArticleFormOpen, setArticleFormOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<any | null>(null);

  const deleteItem = async (path: string, type: 'section' | 'article') => {
    if(!firestore || !window.confirm(t('content.confirmDelete'))) return;
    try {
      await deleteDoc(doc(firestore, path));
      toast({ title: type === 'section' ? t('content.toast.sectionDeleted') : t('content.toast.articleDeleted') });
    } catch(e: any) {
       toast({ variant: 'destructive', title: 'Error', description: e.message });
    }
  }
  // @ts-ignore
  const SectionIcon = (section.icon && LucideIcons[section.icon]) ? LucideIcons[section.icon] : FileText;


  return (
    <AccordionItem value={section.id}>
      <AccordionTrigger className="hover:no-underline">
        <h3 className="text-lg font-semibold flex items-center"><SectionIcon className="mr-2" /> {section.name}</h3>
      </AccordionTrigger>
      <AccordionContent className="pl-6 space-y-4">
        <p className="text-muted-foreground">{section.description}</p>
        <div className="flex gap-2">
            <Dialog open={isSectionFormOpen} onOpenChange={setSectionFormOpen}>
                <DialogTrigger asChild><Button variant="outline" size="sm">{t('content.editSection')}</Button></DialogTrigger>
                <DialogContent>
                    <DialogHeader><DialogTitle>{t('content.editSection')}</DialogTitle></DialogHeader>
                    <SectionForm section={section} onFormSubmit={() => setSectionFormOpen(false)} />
                </DialogContent>
            </Dialog>
            <Button variant="destructive" size="sm" onClick={() => deleteItem(`reference_sections/${section.id}`, 'section')}>
                <Trash2 className="w-4 h-4 mr-2"/> {t('content.deleteSection')}
            </Button>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>{t('content.articles')}</CardTitle>
                 <Dialog open={isArticleFormOpen} onOpenChange={(open) => { if (!open) setSelectedArticle(null); setArticleFormOpen(open);}}>
                    <DialogTrigger asChild>
                        <Button size="sm" className="mt-2"><PlusCircle className="mr-2"/> {t('content.addArticle')}</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader><DialogTitle>{selectedArticle ? t('content.editArticle') : t('content.addArticle')}</DialogTitle></DialogHeader>
                        <ArticleForm article={selectedArticle} sectionId={section.id} onFormSubmit={() => setArticleFormOpen(false)} />
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
              {articlesLoading ? <Loader2 className="animate-spin" /> : (
                <ul className="space-y-2">
                  {articles?.map(article => (
                    <li key={article.id} className="flex justify-between items-center p-2 rounded hover:bg-muted">
                      <span>{article.title}</span>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => { setSelectedArticle(article); setArticleFormOpen(true); }}><Edit className="w-4 h-4"/></Button>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => deleteItem(`reference_sections/${section.id}/articles/${article.id}`, 'article')}><Trash2 className="w-4 h-4"/></Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
        </Card>
      </AccordionContent>
    </AccordionItem>
  );
}

export default function AdminContentPage() {
  const { t } = useTranslation('admin');
  const firestore = useFirestore();
  const [isSectionFormOpen, setSectionFormOpen] = useState(false);

  const sectionsQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, 'reference_sections'), orderBy('order')) : null
  , [firestore]);
  const { data: sections, isLoading } = useCollection(sectionsQuery);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>{t('content.title')}</CardTitle>
          <CardDescription>{t('content.description')}</CardDescription>
        </div>
        <Dialog open={isSectionFormOpen} onOpenChange={setSectionFormOpen}>
            <DialogTrigger asChild>
                <Button size="sm"><PlusCircle className="mr-2" /> {t('content.addSection')}</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader><DialogTitle>{t('content.addSection')}</DialogTitle></DialogHeader>
                <SectionForm onFormSubmit={() => setSectionFormOpen(false)}/>
            </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {isLoading ? <Loader2 className="animate-spin h-8 w-8" /> : (
          <Accordion type="multiple" className="w-full">
            {sections?.map(section => <SectionItem key={section.id} section={section} />)}
          </Accordion>
        )}
      </CardContent>
    </Card>
  );
}
