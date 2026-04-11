import {
    createContext,
    useContext,
    useState,
    useEffect
} from 'react';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../store/authSlice';
import { useFileTransfer } from '../../features/home/hooks/useFileTransfer';

const UploadContext = createContext(null);

export const UploadProvider = ({ children }) => {
    const user = useSelector(selectCurrentUser);
    const [transferType, setTransferType] = useState('files');
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const [selectedMethod, setSelectedMethod] = useState(null);
    const [linkShareType, setLinkShareType] = useState('email');
    const [selfDestruct, setSelfDestruct] = useState(false);
    const [isDownloadAble, setIsDownloadAble] = useState(false);
    const [expiresIn, setExpiresIn] = useState('1');
    const [message, setMessage] = useState('');
    const [recipients, setRecipients] = useState([]);
    const [senderEmail, setSenderEmail] = useState(() => user?.email || localStorage.getItem('senderEmail') || '');
    const [password, setPassword] = useState('');
    const [price, setPrice] = useState('0');
    const [isSellMode, setIsSellMode] = useState(false);
    const [isEmailSuccess, setIsEmailSuccess] = useState(false);
    
    const isEmailPersisted = !!user?.email || !!localStorage.getItem('senderEmail');

    // Transfer hook integrated into context for persistence across navigation
    const {
        isUploading,
        uploadProgress,
        uploadSpeed,
        uploadedBytes,
        totalBytes,
        generatedLink,
        newTransferId,
        setGeneratedLink,
        handleTransfer,
        measureUploadSpeed,
        chunkSize,
        concurrencyLimit
    } = useFileTransfer({
        uploadedFiles,
        setUploadedFiles,
        senderEmail,
        recipients,
        setRecipients,
        transferType,
        expiresIn,
        selectedMethod,
        selfDestruct,
        isDownloadAble,
        message,
        setMessage,
        password,
        price,
        isSellMode
    });

    // Always sync logged-in user's email (takes priority over localStorage)
    useEffect(() => {
        if (user?.email) {
            setSenderEmail(user.email);
            localStorage.setItem('senderEmail', user.email);
        }
    }, [user?.email]);

    useEffect(() => {
        if (senderEmail && !user?.email) {
            localStorage.setItem('senderEmail', senderEmail);
        }
    }, [senderEmail, user?.email]);

    const handleFiles = (files) => {
        const newFiles = Array.from(files);
        const isFolder = newFiles.length > 0 && newFiles[0].webkitRelativePath;

        if (isFolder) {
            const folderMap = {};
            newFiles.forEach((file) => {
                const parts = file.webkitRelativePath.split('/');
                const folderName = parts[0];
                if (!folderMap[folderName]) {
                    folderMap[folderName] = { files: [], totalSize: 0 };
                }
                folderMap[folderName].files.push(file);
                folderMap[folderName].totalSize += file.size;
            });

            const folderEntries = Object.entries(folderMap).map(([name, data]) => ({
                _isFolder: true,
                name,
                size: data.totalSize,
                files: data.files,
                fileCount: data.files.length,
            }));

            setUploadedFiles((prev) => [...prev, ...folderEntries]);
        } else {
            setUploadedFiles((prev) => [...prev, ...newFiles]);
        }

        if (!selectedMethod) setSelectedMethod('email');
    };

    const removeRecipient = (idx) => {
        setRecipients((prev) => prev.filter((_, i) => i !== idx));
    };

    const removeFile = (idx) => {
        setUploadedFiles((prev) => {
            const next = prev.filter((_, i) => i !== idx);
            if (next.length === 0) {
                setSelectedMethod(null);
                setPassword('');
                setPrice('0');
                setIsSellMode(false);
                setMessage('');
                setRecipients([]);
                setSelfDestruct(false);
                setIsDownloadAble(false);
            }
            return next;
        });
    };

    return (
        <UploadContext.Provider
            value={{
                transferType, setTransferType,
                uploadedFiles, setUploadedFiles,
                selectedMethod, setSelectedMethod,
                linkShareType, setLinkShareType,
                selfDestruct, setSelfDestruct,
                isDownloadAble, setIsDownloadAble,
                expiresIn, setExpiresIn,
                message, setMessage,
                recipients, setRecipients,
                senderEmail, setSenderEmail, isEmailPersisted,
                password, setPassword,
                price, setPrice,
                isSellMode, setIsSellMode,
                isEmailSuccess, setIsEmailSuccess,
                handleFiles, removeFile, removeRecipient,
                isUploading, uploadProgress, uploadSpeed, uploadedBytes, totalBytes,
                generatedLink, setGeneratedLink, newTransferId, handleTransfer,
                hasFiles: uploadedFiles.length > 0
            }}
        >
            {children}
        </UploadContext.Provider>
    );
};

export const useUpload = () => useContext(UploadContext);
